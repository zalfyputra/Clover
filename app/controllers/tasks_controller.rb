class TasksController < ApplicationController
  before_action :set_task, only: [ :update, :destroy, :move ]

  def create
    @sprint = Current.user.sprints.find(params[:sprint_id])
    @project = @sprint.project
    @task = Current.user.tasks.new(task_params.merge(sprint: @sprint))
    if @task.save
      respond_to do |format|
        format.turbo_stream do
          render turbo_stream: [
            turbo_stream.append(helpers.dom_id(@sprint, :tasks), @task),
            turbo_stream.replace(helpers.dom_id(@sprint, :new_task_form), partial: "form", locals: { sprint: @sprint, task: Task.new })
          ]
        end
        format.html { redirect_to @project }
      end
    else
      render_invalid
    end
  end

  def update
    if @task.update(task_params)
      respond_to do |format|
        format.turbo_stream { render turbo_stream: turbo_stream.replace(@task) }
        format.html { redirect_to @project }
      end
    else
      render_invalid
    end
  end

  def destroy
    @task.destroy!
    respond_to do |format|
      format.turbo_stream { render turbo_stream: turbo_stream.remove(@task) }
      format.html { redirect_to @project, status: :see_other }
    end
  end

  def move
    target = Current.user.sprints.find(params[:sprint_id])
    return head :unprocessable_entity if target.project_id != @project.id

    @task.update!(sprint: target)
    head :ok
  end

  private
    def set_task
      @task = Current.user.tasks.find(params[:id])
      @sprint = @task.sprint
      @project = @sprint.project
    end

    def task_params
      params.expect(task: [ :title, :description, :status, :due_date, :priority, :story_points, :assignees, :tags ]).tap do |p|
        # The form sends arrays as comma-separated text.
        %w[assignees tags].each { |key| p[key] = p[key].split(",").map(&:strip).compact_blank if p.key?(key) }
      end
    end

    def form_id
      @task.persisted? ? helpers.dom_id(@task, :form) : helpers.dom_id(@sprint, :new_task_form)
    end

    def render_invalid
      respond_to do |format|
        format.turbo_stream do
          render turbo_stream: turbo_stream.replace(form_id, partial: "form", locals: { sprint: @sprint, task: @task }),
            status: :unprocessable_entity
        end
        format.html { render "projects/show", status: :unprocessable_entity }
      end
    end
end
