# frozen_string_literal: true

require 'securerandom'

module Terminations
  class Repo
    def self.instance
      @instance ||= new
    end

    def initialize
      @items = {}
    end

    def all
      @items.values
    end

    def find(id)
      @items.fetch(id)
    end

    def create(attrs)
      id = SecureRandom.uuid
      item = attrs.merge('id' => id)
      @items[id] = item
      item
    end

    def update(id, attrs)
      item = find(id)
      item = item.merge(attrs)
      @items[id] = item
      item
    end

    def delete(id)
      @items.delete(id)
    end
  end
end
