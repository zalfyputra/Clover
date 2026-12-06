module UiHelper
  FOCUS_RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 " \
               "focus-visible:ring-offset-white dark:focus-visible:ring-indigo-400 dark:focus-visible:ring-offset-gray-950".freeze

  BUTTON_BASE = "inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium " \
                "transition-colors disabled:cursor-not-allowed disabled:opacity-50 #{FOCUS_RING}".freeze

  BUTTON_CLASSES = {
    primary: "#{BUTTON_BASE} bg-indigo-600 text-white hover:bg-indigo-500 dark:bg-indigo-600 dark:text-white dark:hover:bg-indigo-500",
    secondary: "#{BUTTON_BASE} border border-gray-300 bg-white text-gray-900 hover:bg-gray-50 " \
               "dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800",
    danger: "#{BUTTON_BASE} bg-red-600 text-white hover:bg-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
  }.transform_values(&:freeze).freeze

  INPUT_CLASSES = "block w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 placeholder:text-gray-500 " \
                  "dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-400 #{FOCUS_RING}".freeze

  PILL_BASE = "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium".freeze

  STATUS_PILL_CLASSES = {
    "todo" => "#{PILL_BASE} bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    "in_progress" => "#{PILL_BASE} bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
    "done" => "#{PILL_BASE} bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
    "cancelled" => "#{PILL_BASE} bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
  }.transform_values(&:freeze).freeze

  CARD_CLASSES = "rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900".freeze

  def button_classes(variant = :primary)
    BUTTON_CLASSES.fetch(variant)
  end

  def input_classes
    INPUT_CLASSES
  end

  def status_pill_classes(status)
    STATUS_PILL_CLASSES.fetch(status.to_s, STATUS_PILL_CLASSES["todo"])
  end

  def card_classes
    CARD_CLASSES
  end
end
