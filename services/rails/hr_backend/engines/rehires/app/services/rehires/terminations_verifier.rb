# frozen_string_literal: true

require 'net/http'
require 'json'

module Rehires
  class TerminationsVerifier
    class VerificationUnavailable < StandardError; end

    def exists?(first_name:, last_name:, mode:, base_url:)
      first = first_name.to_s.strip.downcase
      last = last_name.to_s.strip.downcase
      return false if first.empty? || last.empty?

      case mode.to_s
      when 'http'
        exists_via_http(first:, last:, base_url:)
      else
        exists_in_process(first:, last:)
      end
    end

    private

    def exists_in_process(first:, last:)
      Terminations::Repo.instance.all.any? do |e|
        e['firstName'].to_s.strip.downcase == first && e['lastName'].to_s.strip.downcase == last
      end
    end

    def exists_via_http(first:, last:, base_url:)
      uri = URI.join(base_url, '/terminations/exists')
      uri.query = URI.encode_www_form({ firstName: first, lastName: last })

      http = Net::HTTP.new(uri.host, uri.port)
      http.use_ssl = uri.scheme == 'https'
      http.open_timeout = 1
      http.read_timeout = 1

      req = Net::HTTP::Get.new(uri.request_uri)
      res = http.request(req)
      body = res.body.to_s
      json = body.empty? ? {} : JSON.parse(body)

      if res.is_a?(Net::HTTPSuccess)
        !!json['exists']
      else
        raise VerificationUnavailable, (json['error'] || json['message'] || "HTTP #{res.code}")
      end
    rescue JSON::ParserError, SocketError, Errno::ECONNREFUSED, Net::OpenTimeout, Net::ReadTimeout => e
      raise VerificationUnavailable, e.message
    end
  end
end

