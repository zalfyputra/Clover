class Project < ApplicationRecord
  belongs_to :user
  has_many :sprints, dependent: :restrict_with_error

  broadcasts_to ->(project) { "user_#{project.user_id}_projects" }

  normalizes :name, with: ->(name) { name.strip }
  validates :name, presence: true, length: { maximum: 200 }

  # [done_count, total_count] across every sprint, in one query.
  def task_counts
    Task.joins(:sprint).where(sprints: { project_id: id })
        .pick(Arel.sql("COUNT(*) FILTER (WHERE tasks.status = 'done')"), Arel.sql("COUNT(*)"))
  end
end
