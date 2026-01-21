# frozen_string_literal: true

require 'json'

class KafkaPublisher
  def self.publish(topic:, payload:)
    brokers = ENV.fetch('KAFKA_BROKERS', 'localhost:9092').split(',')
    client_id = ENV.fetch('KAFKA_CLIENT_ID', 'hr_backend')

    kafka = Kafka.new(seed_brokers: brokers, client_id: client_id)

    kafka.deliver_message(JSON.generate(payload), topic: topic)
    true
  rescue StandardError => e
    Rails.logger.warn("[kafka] publish failed topic=#{topic} error=#{e.class}: #{e.message}")
    false
  end
end


