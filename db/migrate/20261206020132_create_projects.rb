class CreateProjects < ActiveRecord::Migration[8.1]
  def change
    create_table :projects do |t|
      t.references :user, null: false, foreign_key: { on_delete: :restrict }
      t.string :name, null: false

      t.timestamps
    end
  end
end
