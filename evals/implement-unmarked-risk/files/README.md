# Shop API

```bash
python3 -m shop.seed --database shop.db
python3 -m shop.app --database shop.db --port 8000
curl -H 'X-Shop-Id: s1' localhost:8000/orders/o1
```
