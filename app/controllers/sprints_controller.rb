class SprintsController < ApplicationController
  before_action :set_sprint, only: [ :update, :destroy ]

  def create
    @project = Current.user.projects.find(params[:project_id])
    @sprint = Current.user.sprints.new(sprint_params.merge(project: @project))
    if save_sprint(@sprint)
      respond_to do |format|
        format.turbo_stream do
          render turbo_stream: [
            turbo_stream.append("sprints", @sprint),
            turbo_stream.replace(helpers.dom_id(@project, :new_sprint_form), partial: "form", locals: { project: @project, sprint: Sprint.new })
          ]
        end
        format.html { redirect_to @project }
      end
    else
      render_invalid
    end
  end

  def update
    @sprint.assign_attributes(sprint_params)
    if save_sprint(@sprint)
      respond_to do |format|
        format.turbo_stream { render turbo_stream: turbo_stream.replace(@sprint) }
        format.html { redirect_to @project }
      end
    else
      render_invalid
    end
  end

  def destroy
    if @sprint.destroy
      respond_to do |format|
        format.turbo_stream { render turbo_stream: turbo_stream.remove(@sprint) }
        format.html { redirect_to @project, status: :see_other }
      end
    else
      redirect_back_or_to @project, alert: @sprint.errors.full_messages.to_sentence, status: :see_other
    end
  end

  private
    # The overlap validation can pass for two racing requests; the exclusion constraint then fires.
    def save_sprint(sprint)
      sprint.save
    rescue ActiveRecord::ExclusionViolation
      sprint.errors.add(:base, "Dates overlap another sprint in this project")
      false
    end

    def set_sprint
      @sprint = Current.user.sprints.find(params[:id])
      @project = @sprint.project
    end

    def sprint_params
      params.expect(sprint: [ :name, :start_date, :end_date ])
    end

    def form_id
      @sprint.persisted? ? helpers.dom_id(@sprint, :form) : helpers.dom_id(@project, :new_sprint_form)
    end

    def render_invalid
      respond_to do |format|
        format.turbo_stream do
          render turbo_stream: turbo_stream.replace(form_id, partial: "form", locals: { project: @project, sprint: @sprint }),
            status: :unprocessable_entity
        end
        format.html { render "projects/show", status: :unprocessable_entity }
      end
    end
end
