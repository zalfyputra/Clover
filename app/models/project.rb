class Project < ApplicationRecord
  belongs_to :user
  has_many :sprints, dependent: :restrict_with_error

  normalizes :name, with: ->(name) { name.strip }
  validates :name, presence: true, length: { maximum: 200 }
end
