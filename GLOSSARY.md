# Papírsárkány webshop

The domain language of the papirsarkany.hu shop: what a customer puts in a cart, what becomes an order, and what the seller issues afterwards.

## Language

**Cart**:
The customer's current selection of products and quantities before an order exists.
_Avoid_: Basket, kosár (in code)

**CartItem**:
One product line in the Cart, including the selected variant of that product.
_Avoid_: Basket item

**Product**:
A sellable item from the catalogue: a kite, reel, rod or twine. Its price is a gross HUF amount.
_Avoid_: Item, cikk

**Order**:
The seller's record of a confirmed purchase: who bought what, for how much, how it is paid for and shipped, and what state it is in.
_Avoid_: Rendelés (in code), purchase, transaction

**Invoice**:
The official NAV e-invoice document issued after an order is paid. It is not a bank account.
_Avoid_: Számla (ambiguous in this project), bill, receipt

**Bank account**:
The seller's account where transfer payments are sent. "Számlaszám" and "Bankszámlaszám" refer to this, never to an Invoice.
_Avoid_: Invoice number

**Company buyer**:
An Order placed on behalf of a business, identified by company name and adószám. A buyer without these is a private buyer (magánszemély).
_Avoid_: B2B account, business customer

**Adószám**:
The Hungarian tax number of a Company buyer, recorded on the Invoice.
_Avoid_: VAT ID (except for the EU-format variant), tax ID in Stripe settings

**Payment method**:
How the customer pays: bank transfer, cash on delivery, card on delivery, or online card.
_Avoid_: Billing option, fizetési mód (in code)

**Shipping method**:
How the order reaches the customer: personal pickup, post, or a Foxpost parcel locker.
_Avoid_: Delivery mode, szállítási mód (in code)
