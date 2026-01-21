# frozen_string_literal: true

module NewHires
  class EmployeesController < ApplicationController
    rescue_from KeyError, with: :not_found

    def index
      render json: repo.all
    end

    def show
      render json: repo.find(params[:id])
    end

    # GET /new_hires/exists?firstName=...&lastName=...
    def exists
      first = params[:firstName].to_s.strip.downcase
      last = params[:lastName].to_s.strip.downcase

      if first.empty? || last.empty?
        render json: { error: 'missing_name' }, status: :bad_request
        return
      end

      found = repo.all.any? do |e|
        e['firstName'].to_s.strip.downcase == first && e['lastName'].to_s.strip.downcase == last
      end

      render json: { exists: found }
    end

    def create
      simulate_semian!
      return if performed?
      render json: repo.create(permitted_params.to_h), status: :created
    end

    def update
      simulate_semian!
      return if performed?
      render json: repo.update(params[:id], permitted_params.to_h)
    end

    def destroy
      simulate_semian!
      return if performed?
      repo.delete(params[:id])
      head :no_content
    end

    private

    def repo
      NewHires::Repo.instance
    end

    def permitted_params
      params.permit(:firstName, :lastName, :residentState, :location, :division, :position)
    end

    def simulate_semian!
      semian_state = request.headers['x-semian-state']
      return if semian_state.nil? || semian_state.strip.empty?

      NewHires::SemianSim.run!(semian_state)
    rescue StandardError => e
      render json: { error: e.message, semian_state: semian_state }, status: :service_unavailable
    end

    def not_found
      render json: { error: 'not_found' }, status: :not_found
    end
  end
end
