class User < ApplicationRecord
  has_secure_password
  has_many :sessions, dependent: :destroy
  has_many :projects, dependent: :restrict_with_error
  has_many :sprints, dependent: :restrict_with_error
  has_many :tasks, dependent: :restrict_with_error

  normalizes :email_address, with: ->(e) { e.strip.downcase }
  validates :email_address, presence: true, uniqueness: true
end
