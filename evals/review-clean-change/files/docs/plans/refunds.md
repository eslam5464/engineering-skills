# Plan: refunds
Status: approved.
1. `POST /orders/{id}/refunds` with `amount_minor` refunds part or all of an order.
2. All refunds of one order together never exceed what was paid.
3. A refund is refused more than 30 days after payment.
4. The customer gets an email for each refund that was saved.
5. Refused: 409 with the reason. Unknown order: 404.
Not included: refund reasons, reports.
