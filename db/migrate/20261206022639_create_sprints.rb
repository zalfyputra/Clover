class CreateSprints < ActiveRecord::Migration[8.1]
  def change
    enable_extension "btree_gist"
    create_table :sprints do |t|
      t.references :user, null: false, foreign_key: { on_delete: :restrict }
      t.references :project, null: false, foreign_key: { on_delete: :restrict }
      t.string :name, null: false
      t.date :start_date, null: false
      t.date :end_date, null: false
      t.timestamps
    end
    add_check_constraint :sprints, "end_date >= start_date", name: "sprints_dates_order"
    reversible do |dir|
      dir.up do
        execute <<~SQL
          ALTER TABLE sprints ADD CONSTRAINT sprints_no_overlap
          EXCLUDE USING gist (project_id WITH =, daterange(start_date, end_date, '[]') WITH &&);
        SQL
      end
    end
  end
end
