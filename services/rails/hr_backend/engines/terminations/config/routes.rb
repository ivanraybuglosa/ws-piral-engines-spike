Terminations::Engine.routes.draw do
  scope defaults: { format: :json } do
    get '/', to: 'employees#index'
    get '/exists', to: 'employees#exists'
    post '/', to: 'employees#create'
    get '/:id', to: 'employees#show'
    patch '/:id', to: 'employees#update'
    delete '/:id', to: 'employees#destroy'
  end
end
