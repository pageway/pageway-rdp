use std::net::SocketAddr;
use std::sync::Mutex;

use anyhow::{anyhow, Context, Result};
use windows_sys::Win32::Foundation::{ERROR_INSUFFICIENT_BUFFER, ERROR_MORE_DATA, WIN32_ERROR};
use windows_sys::Win32::NetworkManagement::IpHelper::{
    GetExtendedTcpTable, TCP_TABLE_OWNER_PID_LISTENER,
};
use windows_sys::Win32::System::Registry::{RegGetValueW, HKEY_LOCAL_MACHINE, RRF_RT_REG_DWORD};
use windows_sys::Win32::System::Services::{
    CloseServiceHandle, OpenSCManagerW, OpenServiceW, QueryServiceStatusEx, SC_HANDLE,
    SC_MANAGER_CONNECT, SC_STATUS_PROCESS_INFO, SERVICE_QUERY_STATUS, SERVICE_RUNNING,
    SERVICE_STATUS_PROCESS,
};

const RDP_PORT_KEY: &str =
    "SYSTEM\\CurrentControlSet\\Control\\Terminal Server\\WinStations\\RDP-Tcp";
const RDP_POLICY_KEY: &str = "SOFTWARE\\Policies\\Microsoft\\Windows NT\\Terminal Services";
const RDP_POLICY_VALUE: &str = "fDenyTSConnections";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RdpHostErrorCode {
    GroupPolicy,
    DetectionFailed,
    Unavailable,
    InvalidPort,
    PortMismatch,
    ServiceStopped,
    NotListening,
}

impl RdpHostErrorCode {
    fn as_str(self) -> &'static str {
        match self {
            Self::GroupPolicy => "PAGEWAY_HOST_GROUP_POLICY",
            Self::DetectionFailed => "PAGEWAY_HOST_DETECTION_FAILED",
            Self::Unavailable => "PAGEWAY_HOST_UNAVAILABLE",
            Self::InvalidPort => "PAGEWAY_HOST_INVALID_PORT",
            Self::PortMismatch => "PAGEWAY_HOST_PORT_MISMATCH",
            Self::ServiceStopped => "PAGEWAY_HOST_SERVICE_STOPPED",
            Self::NotListening => "PAGEWAY_HOST_NOT_LISTENING",
        }
    }
}

#[derive(Debug)]
pub struct RdpHostError {
    code: RdpHostErrorCode,
    source: anyhow::Error,
}

impl RdpHostError {
    fn new(code: RdpHostErrorCode, source: anyhow::Error) -> Self {
        Self { code, source }
    }

    fn detection(source: anyhow::Error) -> Self {
        Self::new(RdpHostErrorCode::DetectionFailed, source)
    }

    fn unavailable(source: anyhow::Error) -> Self {
        Self::new(RdpHostErrorCode::Unavailable, source)
    }

    pub fn code(&self) -> &'static str {
        self.code.as_str()
    }
}

impl std::fmt::Display for RdpHostError {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(formatter, "{:#}", self.source)
    }
}

impl std::error::Error for RdpHostError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        Some(self.source.as_ref())
    }
}

pub struct RdpHost {
    cache: Mutex<Option<(u16, u32)>>,
}

impl RdpHost {
    pub const fn new() -> Self {
        Self {
            cache: Mutex::new(None),
        }
    }

    pub fn resolve(&self) -> std::result::Result<SocketAddr, RdpHostError> {
        let configured_port =
            read_dword(RDP_PORT_KEY, "PortNumber").map_err(RdpHostError::unavailable)?;
        let port = u16::try_from(configured_port)
            .ok()
            .filter(|port| *port != 0)
            .ok_or_else(|| {
                RdpHostError::new(
                    RdpHostErrorCode::InvalidPort,
                    anyhow!("RDP port {configured_port} is invalid; expected 1 to 65535"),
                )
            })?;
        let tcp_table = TcpTable::read().map_err(RdpHostError::detection)?;
        let service = TermService::open().map_err(RdpHostError::unavailable)?;
        let service_status = service.status().map_err(RdpHostError::detection)?;
        let pid = service_status.dwProcessId;
        let current_port = tcp_table.find_listener(pid);
        if read_dword(RDP_POLICY_KEY, RDP_POLICY_VALUE).ok() == Some(1) {
            return Err(RdpHostError::new(
                RdpHostErrorCode::GroupPolicy,
                anyhow!("Remote Desktop is disabled by Group Policy. Ask the Windows administrator to enable RDP; Pageway RDP will not override the policy."),
            ));
        }

        if current_port != Some(port) {
            let previous = self
                .cache
                .lock()
                .expect("RDP port lock")
                .replace((port, pid));
            if previous != Some((port, pid)) {
                match current_port {
                    Some(actual) => tracing::warn!(
                        configured = port,
                        actual,
                        "RDP listener differs from its configured port"
                    ),
                    None => tracing::warn!(port, "RDP port is not currently listening"),
                }
            }
            match current_port {
                Some(actual) => {
                    return Err(RdpHostError::new(
                        RdpHostErrorCode::PortMismatch,
                        anyhow!(
                            "RDP is configured for port {port}, but TermService is still listening on port {actual}. Restart Remote Desktop Services outside an active session, then reconnect."
                        ),
                    ));
                }
                None => {
                    if service_status.dwCurrentState != SERVICE_RUNNING {
                        return Err(RdpHostError::new(
                            RdpHostErrorCode::ServiceStopped,
                            anyhow!("Remote Desktop Services (TermService) is not running. Restart Pageway RDP setup to prepare the native RDP service."),
                        ));
                    }
                    return Err(RdpHostError::new(
                        RdpHostErrorCode::NotListening,
                        anyhow!(
                            "RDP is configured for port {port}, but TermService is not listening on it. Check the RDP listener and port availability. If the port was just changed, restart Remote Desktop Services outside an active session."
                        ),
                    ));
                }
            }
        }

        Ok(SocketAddr::from(([127, 0, 0, 1], port)))
    }
}

fn read_dword(key: &str, value: &str) -> Result<u32> {
    let key = wide(key);
    let value = wide(value);
    let mut data = 0u32;
    let mut size = std::mem::size_of::<u32>() as u32;
    // SAFETY: key/value are NUL-terminated UTF-16 strings; data and size point to valid writable storage.
    let result = unsafe {
        RegGetValueW(
            HKEY_LOCAL_MACHINE,
            key.as_ptr(),
            value.as_ptr(),
            RRF_RT_REG_DWORD,
            std::ptr::null_mut(),
            (&mut data as *mut u32).cast(),
            &mut size,
        )
    };
    check_win32(result).with_context(|| format!("read registry value {value:?}"))?;
    if size != std::mem::size_of::<u32>() as u32 {
        return Err(anyhow!("registry value has an unexpected size"));
    }
    Ok(data)
}

fn wide(text: &str) -> Vec<u16> {
    text.encode_utf16().chain(std::iter::once(0)).collect()
}

fn check_win32(result: WIN32_ERROR) -> Result<()> {
    if result == 0 {
        Ok(())
    } else {
        Err(std::io::Error::from_raw_os_error(result as i32).into())
    }
}

struct TermService {
    manager: SC_HANDLE,
    service: SC_HANDLE,
}

impl TermService {
    fn open() -> Result<Self> {
        // SAFETY: null names select the local SCM and default database; returned handles are owned below.
        let manager =
            unsafe { OpenSCManagerW(std::ptr::null(), std::ptr::null(), SC_MANAGER_CONNECT) };
        if manager.is_null() {
            return Err(last_error("open the service manager"));
        }
        let name = wide("TermService");
        // SAFETY: manager is valid and name is a NUL-terminated UTF-16 service name.
        let service = unsafe { OpenServiceW(manager, name.as_ptr(), SERVICE_QUERY_STATUS) };
        if service.is_null() {
            // SAFETY: manager is a valid service-manager handle returned above.
            unsafe { CloseServiceHandle(manager) };
            return Err(last_error("open TermService"));
        }
        Ok(Self { manager, service })
    }

    fn status(&self) -> Result<SERVICE_STATUS_PROCESS> {
        let mut status = SERVICE_STATUS_PROCESS::default();
        let mut bytes = 0;
        // SAFETY: service is valid; status is the required structure for SC_STATUS_PROCESS_INFO.
        let success = unsafe {
            QueryServiceStatusEx(
                self.service,
                SC_STATUS_PROCESS_INFO,
                (&mut status as *mut SERVICE_STATUS_PROCESS).cast(),
                std::mem::size_of::<SERVICE_STATUS_PROCESS>() as u32,
                &mut bytes,
            )
        };
        if success == 0 {
            return Err(last_error("query TermService"));
        }
        Ok(status)
    }
}

impl Drop for TermService {
    fn drop(&mut self) {
        // SAFETY: both handles are valid and are closed exactly once here.
        unsafe {
            CloseServiceHandle(self.service);
            CloseServiceHandle(self.manager);
        }
    }
}

fn last_error(operation: &str) -> anyhow::Error {
    anyhow!(std::io::Error::last_os_error()).context(operation.to_owned())
}

struct TcpTable {
    rows: Vec<u8>,
}

impl TcpTable {
    fn read() -> Result<Self> {
        let mut size = 0u32;
        let mut rows = Vec::new();
        for _ in 0..4 {
            rows.resize(size as usize, 0);
            let buffer = if rows.is_empty() {
                std::ptr::null_mut()
            } else {
                rows.as_mut_ptr().cast()
            };
            // SAFETY: buffer is either null for a size query or valid for size writable bytes;
            // the API updates size when the listener table grows between calls.
            let result = unsafe {
                GetExtendedTcpTable(buffer, &mut size, 0, 2, TCP_TABLE_OWNER_PID_LISTENER, 0)
            };
            if result == 0 {
                if size as usize > rows.len() {
                    return Err(anyhow!("TCP listener table grew unexpectedly"));
                }
                rows.truncate(size as usize);
                return Ok(Self { rows });
            }
            if result != ERROR_MORE_DATA && result != ERROR_INSUFFICIENT_BUFFER {
                check_win32(result)?;
            }
        }
        Err(anyhow!("TCP listener table kept growing during the query"))
    }

    fn find_listener(&self, pid: u32) -> Option<u16> {
        self.rows()
            .find(|(owner, _)| *owner == pid)
            .map(|(_, port)| port)
    }

    fn rows(&self) -> impl Iterator<Item = (u32, u16)> + '_ {
        let count = self.u32_at(0).unwrap_or(0) as usize;
        (0..count).filter_map(move |row| {
            let base = 4usize.checked_add(row.checked_mul(24)?)?;
            Some((
                self.u32_at(base + 20)?,
                u16::from_be((self.u32_at(base + 8)? & 0xffff) as u16),
            ))
        })
    }

    fn u32_at(&self, offset: usize) -> Option<u32> {
        Some(u32::from_ne_bytes(
            self.rows.get(offset..offset + 4)?.try_into().ok()?,
        ))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_ipv4_listener_rows() {
        let mut bytes = Vec::new();
        bytes.extend_from_slice(&2u32.to_ne_bytes());
        for (pid, port) in [(100u32, 3389u16), (200u32, 3390u16)] {
            bytes.extend_from_slice(&0u32.to_ne_bytes());
            bytes.extend_from_slice(&0u32.to_ne_bytes());
            bytes.extend_from_slice(&(u32::from(port.to_be())).to_ne_bytes());
            bytes.extend_from_slice(&0u32.to_ne_bytes());
            bytes.extend_from_slice(&0u32.to_ne_bytes());
            bytes.extend_from_slice(&pid.to_ne_bytes());
        }
        let table = TcpTable { rows: bytes };
        assert_eq!(table.find_listener(100), Some(3389));
        assert_eq!(table.find_listener(200), Some(3390));
        assert_eq!(table.find_listener(300), None);
    }

    #[test]
    fn rejects_truncated_listener_rows() {
        let table = TcpTable {
            rows: 1u32.to_ne_bytes().to_vec(),
        };
        assert_eq!(table.rows().count(), 0);
    }
}
