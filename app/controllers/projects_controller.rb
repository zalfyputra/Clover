class ProjectsController < ApplicationController
  before_action :set_project, only: [ :show, :update, :destroy ]

  def index
    @projects = Current.user.projects.order(:name)
    @project = Project.new
  end

  def show
  end

  def create
    @project = Current.user.projects.new(project_params)
    if @project.save
      respond_to do |format|
        format.turbo_stream do
          render turbo_stream: [
            turbo_stream.append("projects", @project),
            turbo_stream.replace(helpers.dom_id(Project.new, :form), partial: "form", locals: { project: Project.new })
          ]
        end
        format.html { redirect_to @project }
      end
    else
      @projects = Current.user.projects.order(:name)
      render_invalid :index
    end
  end

  def update
    if @project.update(project_params)
      respond_to do |format|
        format.turbo_stream do
          render turbo_stream: [
            # update renders strings unescaped, so escape the user-supplied name
            turbo_stream.update(helpers.dom_id(@project, :name), ERB::Util.html_escape(@project.name)),
            turbo_stream.replace(helpers.dom_id(@project, :form), partial: "form", locals: { project: @project })
          ]
        end
        format.html { redirect_to @project }
      end
    else
      render_invalid :show
    end
  end

  def destroy
    @project.destroy!
    redirect_to projects_path, status: :see_other
  end

  private
    def set_project
      @project = Current.user.projects.find(params[:id])
    end

    def project_params
      params.expect(project: [ :name ])
    end

    def render_invalid(template)
      respond_to do |format|
        format.turbo_stream do
          render turbo_stream: turbo_stream.replace(helpers.dom_id(@project, :form), partial: "form", locals: { project: @project }),
            status: :unprocessable_entity
        end
        format.html { render template, status: :unprocessable_entity }
      end
    end
end
