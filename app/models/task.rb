class Task < ApplicationRecord
  STATUSES = %w[todo in_progress done cancelled].freeze

  belongs_to :user
  belongs_to :sprint

  broadcasts_to ->(task) { "project_#{task.sprint.project_id}" }

  validates :title, presence: true, length: { maximum: 500 }
  validates :status, inclusion: { in: STATUSES }
  validates :story_points, numericality: { greater_than_or_equal_to: 0, less_than_or_equal_to: 999.9 }
end
