# 0002: Paid orders never change
Status: accepted. A row in `orders` is a record of a payment that happened. We
never update or delete it. Later events are new rows in their own table.
