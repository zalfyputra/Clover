class Task < ApplicationRecord
  STATUSES = %w[todo in_progress done cancelled].freeze

  belongs_to :user
  belongs_to :sprint

  # Each sprint has its own task list on the project page, so inserts target it.
  broadcasts_to ->(task) { "project_#{task.sprint.project_id}" },
                target: ->(task) { ActionView::RecordIdentifier.dom_id(task.sprint, :tasks) }

  validates :title, presence: true, length: { maximum: 500 }
  validates :status, inclusion: { in: STATUSES }
  validates :story_points, numericality: { greater_than_or_equal_to: 0, less_than_or_equal_to: 999.9 }
end
