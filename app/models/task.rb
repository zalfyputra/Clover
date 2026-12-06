class Task < ApplicationRecord
  STATUSES = %w[todo in_progress done cancelled].freeze

  belongs_to :user
  belongs_to :sprint

  # Each sprint has its own task list on the project page, so inserts target it.
  # Spelled out instead of broadcasts_to so a sprint move can relocate the li.
  after_create_commit  -> { broadcast_append_later_to project_stream, target: sprint_list_id }
  after_update_commit  :broadcast_task_change
  after_destroy_commit -> { broadcast_remove_to project_stream }

  validates :title, presence: true, length: { maximum: 500 }
  validates :status, inclusion: { in: STATUSES }
  validates :story_points, numericality: { greater_than_or_equal_to: 0, less_than_or_equal_to: 999.9 }

  private
    def project_stream
      "project_#{sprint.project_id}"
    end

    def sprint_list_id
      ActionView::RecordIdentifier.dom_id(sprint, :tasks)
    end

    # Sprints in a move share a project (TasksController#move), so one stream covers both lists.
    def broadcast_task_change
      if saved_change_to_sprint_id?
        broadcast_remove_to project_stream
        broadcast_append_later_to project_stream, target: sprint_list_id
      else
        broadcast_replace_later_to project_stream
      end
    end
end
