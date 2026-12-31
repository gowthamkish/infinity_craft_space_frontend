// Store-level FAQs for AEO/GEO: the same Q&A render visibly on the home
// page, ship as FAQPage JSON-LD, and are mirrored in public/llms.txt —
// keep all three in sync. Every answer states only facts verified in
// this codebase (ReturnPolicy page, guest checkout flow, Razorpay
// checkout, CustomOrderModal dispatch notice, ContactUs page). Do not
// add delivery-day, free-shipping or payment-method claims here without
// a matching fact in the store's own pages.
export const STORE_FAQS = [
  {
    q: "What does Infinity Craft Space sell?",
    a: "Infinity Craft Space sells handmade and customisable crafts and gifts made in India: hair accessories (including jadabilla and artificial jasmine and mullai strings), embroidery hoops, crochet keychains, resin art, jewellery, potli bags and personalised gifts. It does not sell craft supplies or raw materials.",
  },
  {
    q: "Do you deliver across India?",
    a: "Yes. Infinity Craft Space delivers across India. Shipping is calculated at checkout based on your delivery location, and estimated delivery timelines are shown at checkout; you can also enter your pincode on a product page for a delivery estimate.",
  },
  {
    q: "What is your return policy?",
    a: "Return requests must be submitted within 7 days of delivery, and items must be unused and in their original packaging. Custom or personalised items are non-returnable. Approved refunds are issued to the original payment method. See the Return Policy page for the documentation required and the full process.",
  },
  {
    q: "Can I order without creating an account?",
    a: "Yes. Guest checkout is available: you can place an order with just your name, email and phone number, and your order confirmation and tracking updates are emailed to you. Creating an account is optional.",
  },
  {
    q: "Can products be personalised or customised?",
    a: "Many products can be personalised — look for the Customizable badge on the product page, where you can add a name, date or short message. Customised items are handcrafted to order and dispatch in 10–12 business days, after which standard delivery timelines apply.",
  },
  {
    q: "How do I pay?",
    a: "Payments are taken through secure checkout powered by Razorpay. Your order is confirmed after successful payment.",
  },
  {
    q: "How can I contact Infinity Craft Space?",
    a: "Email infinitycraftspacejsag@gmail.com or use the Contact Us page at infinitycraftspace.com/contact-us.",
  },
];

// HowTo for the visible "How it works" steps already on the home page
// (Browse & Discover → Personalize It → Delivered with Love). There is
// no standalone custom-order page; CustomOrderModal is a checkout
// dispatch notice, so the HowTo lives with the visible steps instead.
export const CUSTOM_ORDER_HOWTO = {
  "@type": "HowTo",
  name: "How to order a personalised gift from Infinity Craft Space",
  description:
    "Browse handmade and customisable gifts, personalise your piece, and have it handcrafted and delivered across India.",
  step: [
    {
      "@type": "HowToStep",
      position: 1,
      name: "Browse & Discover",
      text: "Browse the catalogue at infinitycraftspace.com/products or shop by category at infinitycraftspace.com/categories, and open the product you like.",
      url: "https://infinitycraftspace.com/products",
    },
    {
      "@type": "HowToStep",
      position: 2,
      name: "Personalize It",
      text: "On a product marked Customizable, add a name, date or short message so the piece is made uniquely yours, then add it to your cart.",
    },
    {
      "@type": "HowToStep",
      position: 3,
      name: "Checkout and delivery",
      text: "Check out as a guest or with an account and pay securely via Razorpay. Customised items are handcrafted to order and dispatch in 10–12 business days, then are delivered across India.",
    },
  ],
};
