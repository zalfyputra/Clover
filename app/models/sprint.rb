class Sprint < ApplicationRecord
  belongs_to :user
  belongs_to :project
  has_many :tasks, dependent: :restrict_with_error

  # Re-render the whole list so new or moved sprints land in start_date order.
  after_commit :broadcast_sprint_list

  validates :name, :start_date, :end_date, presence: true
  validate :end_date_not_before_start_date
  validate :no_overlap

  # Inclusive on both ends; the sprints_no_overlap constraint is the final guard.
  def overlaps?
    return false unless project_id && start_date && end_date

    Sprint.where(project_id: project_id).where.not(id: id)
          .where("start_date <= ? AND end_date >= ?", end_date, start_date).exists?
  end

  private

  def broadcast_sprint_list
    broadcast_replace_to "project_#{project_id}", target: "sprints",
      partial: "projects/sprints", locals: { project: project }
  end

  def end_date_not_before_start_date
    return unless start_date && end_date && end_date < start_date

    errors.add(:end_date, "must be on or after the start date")
  end

  def no_overlap
    return if errors[:end_date].any?

    errors.add(:base, "Dates overlap another sprint in this project") if overlaps?
  end
end
