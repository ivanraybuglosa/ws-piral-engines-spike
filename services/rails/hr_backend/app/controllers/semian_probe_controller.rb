# frozen_string_literal: true

class SemianProbeController < ActionController::API
  # Used by the gateway/engines to simulate Semian behavior.
  # GET /semian_probe?mode=ok|timeout|failed
  def show
    mode = params[:mode].to_s

    case mode
    when '', 'ok'
      render json: { ok: true }
    when 'failed'
      render json: { ok: false, error: 'failed' }, status: :service_unavailable
    when 'timeout'
      # Sleep longer than the Net::HTTP open/read timeouts in SemianSim (0.25s)
      sleep 1
      render json: { ok: true, delayed: true }
    else
      render json: { ok: false, error: 'invalid_mode', mode: mode }, status: :bad_request
    end
  end
end

