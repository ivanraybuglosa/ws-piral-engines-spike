require_relative "lib/terminations/version"

Gem::Specification.new do |spec|
  spec.name        = "terminations"
  spec.version     = Terminations::VERSION
  spec.authors     = ["Ivan Buglosa"]
  spec.email       = ["ivanraybuglosa@gmail.com"]
  spec.homepage    = "https://example.com"
  spec.summary     = "HR engine"
  spec.description = "HR engine (spike)"

  # Prevent pushing this gem to RubyGems.org. To allow pushes either set the "allowed_push_host"
  # to allow pushing to a single host or delete this section to allow pushing to any host.
  spec.metadata["allowed_push_host"] = "https://example.com"

  spec.metadata["homepage_uri"] = spec.homepage
  spec.metadata["source_code_uri"] = "https://example.com"
  spec.metadata["changelog_uri"] = "https://example.com"

  spec.files = Dir.chdir(File.expand_path(__dir__)) do
    Dir["{app,config,db,lib}/**/*", "MIT-LICENSE", "Rakefile", "README.md"]
  end

  spec.add_dependency "rails", ">= 7.1.6"
end
