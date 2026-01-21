# frozen_string_literal: true

require 'net/http'

module Terminations
  class SemianSim
    def self.run!(semian_state)
      semian_state = semian_state.to_s

      uri = URI('http://localhost:3000/semian_probe')
      uri.query = URI.encode_www_form(mode: semian_state)

      http = Net::HTTP.new(uri.host, uri.port)
      http.open_timeout = 1
      http.read_timeout = 1

      # Semian net_http adapter will protect this request using the global
      # Semian::NetHTTP.semian_configuration proc (configured at boot).
      res = http.request(Net::HTTP::Get.new(uri))

      raise StandardError, 'semian_probe_failed' if res.code.to_i >= 400

      true
    end
  end
end
