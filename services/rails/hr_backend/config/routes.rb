Rails.application.routes.draw do
  get '/semian_probe', to: 'semian_probe#show'
  mount NewHires::Engine, at: '/new_hires'
  mount Rehires::Engine, at: '/rehires'
  mount Terminations::Engine, at: '/terminations'
  # Define your application routes per the DSL in https://guides.rubyonrails.org/routing.html

  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  # Can be used by load balancers and uptime monitors to verify that the app is live.
  get "up" => "rails/health#show", as: :rails_health_check

  # Defines the root path route ("/")
  # root "posts#index"
end
