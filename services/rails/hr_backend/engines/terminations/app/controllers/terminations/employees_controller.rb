# frozen_string_literal: true

module Terminations
  class EmployeesController < ApplicationController
    rescue_from KeyError, with: :not_found

    def index
      render json: repo.all
    end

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

    def show
      render json: repo.find(params[:id])
    end

    def create
      simulate_semian!
      return if performed?

      verify_mode = request.headers['x-verify-mode'].to_s
      attrs = permitted_params.to_h

      started = Process.clock_gettime(Process::CLOCK_MONOTONIC)
      begin
        ok_new_hires = NewHiresVerifier.new.exists?(
          first_name: attrs['firstName'],
          last_name: attrs['lastName'],
          mode: verify_mode,
          base_url: request.base_url,
        )
      rescue NewHiresVerifier::VerificationUnavailable => e
        elapsed_ms = ((Process.clock_gettime(Process::CLOCK_MONOTONIC) - started) * 1000).round
        render json: {
                 error: "Verification unavailable. Please try again. (validation: #{elapsed_ms}ms)",
                 code: 'verification_unavailable',
                 message: e.message,
                 validation_ms: elapsed_ms,
               },
               status: :service_unavailable
        return
      end

      elapsed_ms = ((Process.clock_gettime(Process::CLOCK_MONOTONIC) - started) * 1000).round

      unless ok_new_hires
        render json: {
                 error: "Employee not found in New Hires. Create a new hire first. (validation: #{elapsed_ms}ms)",
                 code: 'employee_not_found',
                 validation_ms: elapsed_ms,
               },
               status: :unprocessable_entity
        return
      end

      response.set_header('x-validation-ms', elapsed_ms.to_s)
      render json: repo.create(attrs), status: :created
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
      Terminations::Repo.instance
    end

    def permitted_params
      params.permit(:firstName, :lastName, :residentState, :location, :division, :position)
    end

    def simulate_semian!
      semian_state = request.headers['x-semian-state']
      return if semian_state.nil? || semian_state.strip.empty?

      Terminations::SemianSim.run!(semian_state)
    rescue StandardError => e
      render json: { error: e.message, semian_state: semian_state }, status: :service_unavailable
    end

    def not_found
      render json: { error: 'not_found' }, status: :not_found
    end
  end
end
