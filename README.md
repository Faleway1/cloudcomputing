users = User.all
users.each do |user|
  user.orders.count
end

users = User.includes(:orders)
users.each do |user|
  user.orders.size
end

total = orders.map(&:price).sum

total = Order.sum(:price)

def premium?
  user_formulas.paid.exists? || lifetime_premium?
end

Rails.cache.fetch("analytics/kpis", expires_in: 15.minutes) do
  compute_kpis
end
