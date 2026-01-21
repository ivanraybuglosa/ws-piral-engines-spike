require 'semian'
require 'semian/net_http'

Semian.default_force_config_validation = false

# Configure Semian net_http adapter once at boot.
# The configuration proc is called with (host, port). Returning nil disables Semian
# for that host/port.
Semian::NetHTTP.semian_configuration = proc do |host, port|
  {
    name: "hr_backend_#{host}_#{port}",
    tickets: 10,
    success_threshold: 1,
    error_threshold: 1,
    error_timeout: 1,
    timeout: 0.25,
    bulkhead: false,
    dynamic: true,
    open_circuit_server_errors: true,
  }
end
