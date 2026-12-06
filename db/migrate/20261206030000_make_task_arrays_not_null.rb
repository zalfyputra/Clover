class MakeTaskArraysNotNull < ActiveRecord::Migration[8.1]
  def change
    change_column_null :tasks, :assignees, false, []
    change_column_null :tasks, :tags, false, []
  end
end
