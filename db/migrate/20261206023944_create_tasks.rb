class CreateTasks < ActiveRecord::Migration[8.1]
  def change
    create_table :tasks do |t|
      t.references :user, null: false, foreign_key: { on_delete: :restrict }
      t.references :sprint, null: false, foreign_key: { on_delete: :restrict }
      t.string :title, null: false
      t.text :description
      t.string :status, null: false, default: "todo"
      t.date :due_date
      t.string :priority
      t.decimal :story_points, precision: 4, scale: 1, null: false, default: 0
      t.string :assignees, array: true, default: []
      t.string :tags, array: true, default: []
      t.timestamps
    end
  end
end
