class Project < ApplicationRecord
  belongs_to :user

  normalizes :name, with: ->(name) { name.strip }
  validates :name, presence: true, length: { maximum: 200 }
end
