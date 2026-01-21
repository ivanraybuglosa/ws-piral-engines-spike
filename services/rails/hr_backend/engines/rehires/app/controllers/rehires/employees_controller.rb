# frozen_string_literal: true

module Rehires
  class EmployeesController < ApplicationController
    rescue_from KeyError, with: :not_found

    def index
      render json: repo.all
    end

    def show
      render json: repo.find(params[:id])
    end

    def create
      simulate_semian!
      return if performed?

      verify_mode = request.headers['x-verify-mode'].to_s
      attrs = permitted_params.to_h

      # Verification: employee must exist in Terminations to be rehired.
      started = Process.clock_gettime(Process::CLOCK_MONOTONIC)
      begin
        ok_terminations = TerminationsVerifier.new.exists?(
          first_name: attrs['firstName'],
          last_name: attrs['lastName'],
          mode: verify_mode,
          base_url: request.base_url,
        )
      rescue TerminationsVerifier::VerificationUnavailable => e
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

      unless ok_terminations
        render json: {
                 error: "Employee not found in Terminations. Terminate employee first. (validation: #{elapsed_ms}ms)",
                 code: 'employee_not_found_in_terminations',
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
      Rehires::Repo.instance
    end

    def permitted_params
      params.permit(:firstName, :lastName, :residentState, :location, :division, :position)
    end

    def simulate_semian!
      semian_state = request.headers['x-semian-state']
      return if semian_state.nil? || semian_state.strip.empty?

      Rehires::SemianSim.run!(semian_state)
    rescue StandardError => e
      render json: { error: e.message, semian_state: semian_state }, status: :service_unavailable
    end

    def not_found
      render json: { error: 'not_found' }, status: :not_found
    end
  end
end
