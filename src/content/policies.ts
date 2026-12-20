/**
 * Store policy pages (/policies/[page]). Edit the wording here: both languages live side by side.
 * Business terms to review before going live are the shipping/return clauses and the breakage rule.
 */
import type { Locale } from "@/types/store";

export const POLICY_PAGES = ["shipping-returns", "terms", "privacy"] as const;
export type PolicyPage = (typeof POLICY_PAGES)[number];

export const POLICIES_UPDATED = { ar: "20 كانون الأول 2026", en: "December 20, 2026" };

export interface PolicySection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  /** Visually highlighted (gold border) — used for the fee rules customers must notice. */
  highlight?: boolean;
}

export interface PolicyDoc {
  title: string;
  intro: string;
  sections: PolicySection[];
}

const shippingAr: PolicyDoc = {
  title: "سياسة الشحن والتغليف والإرجاع",
  intro: "نحرص في عالم الكريستال على أن تصلك كل قطعة سليمة وكما اخترتها. توضّح هذه الصفحة كيف نغلّف طلبك ونشحنه، ومتى يمكنك تعديله أو إلغاؤه أو إرجاعه.",
  sections: [
    {
      heading: "التغليف",
      bullets: [
        "تُغلَّف القطع الزجاجية والبورسلان والكريستال تغليفاً محكماً مقاوماً للكسر قبل تسليمها لشركة الشحن.",
        "نفحص كل قطعة قبل التغليف للتأكد من سلامتها ومطابقتها للطلب.",
      ],
    },
    {
      heading: "التوصيل",
      bullets: [
        "نوصل إلى جميع المحافظات السورية عبر شركات شحن معتمدة.",
        "رسوم الشحن تختلف من محافظة لأخرى، ونبلغك بها مع موعد التوصيل المتوقع عبر واتساب عند تأكيد الطلب.",
        "يرجى التأكد من صحة الاسم والعنوان؛ التأخير الناتج عن بيانات غير صحيحة لا يتحمله المتجر.",
      ],
    },
    {
      heading: "الدفع",
      bullets: [
        "الدفع عند الاستلام نقداً لمندوب التوصيل.",
        "أو بحوالة عبر شام كاش قبل تسليم الطلب لشركة الشحن.",
        "رسوم الشحن غير مشمولة في إجمالي المنتجات وتُضاف حسب المحافظة.",
      ],
    },
    {
      heading: "تعديل الطلب أو إلغاؤه",
      highlight: true,
      bullets: [
        "قبل تسليم الطلب لشركة الشحن: يمكنك تعديل الطلب أو إلغاؤه مجاناً. ما دام الطلب «قيد المراجعة» يمكنك ذلك بنفسك من رابط تتبع الطلب، وبعد تأكيده تواصل معنا عبر واتساب.",
        "بعد تسليم الطلب لشركة الشحن أو أثناء الشحن: يبقى التعديل أو الإلغاء ممكناً، لكن يتحمّل الزبون رسوم الشحن فقط، دون أي رسوم أو غرامات إضافية.",
      ],
    },
    {
      heading: "الإرجاع",
      highlight: true,
      bullets: [
        "يمكنك طلب الإرجاع خلال 3 أيام من يوم استلام الشحنة.",
        "يتحمّل الزبون رسوم الشحن فقط في حالة الإرجاع، ويُعاد إليه ثمن القطع المرتجعة كاملاً.",
        "يُشترط أن تكون القطع غير مستعملة، بحالتها الأصلية، ومع تغليفها الأصلي قدر الإمكان.",
        "لطلب الإرجاع راسلنا عبر واتساب مع رقم الفاتورة (CRY-…) وصور للقطع.",
      ],
    },
    {
      heading: "وصول قطعة مكسورة أو غير مطابقة",
      highlight: true,
      bullets: [
        "افحص الشحنة فور استلامها. إذا وصلت قطعة مكسورة أو مختلفة عن طلبك، صوّرها مع التغليف وأرسل الصورة عبر واتساب خلال ساعات قليلة من الاستلام.",
        "في هذه الحالة نستبدل القطعة أو نعيد ثمنها دون أن يتحمّل الزبون أي رسوم شحن.",
        "إذا مرّت 24 ساعة على استلام الشحنة دون إرسال صورة للقطعة المكسورة، يُعتبر الطلب مستلَماً كاملاً وسليماً، ويُخلي المتجر مسؤوليته عن أي كسر بعد ذلك.",
      ],
    },
  ],
};

const shippingEn: PolicyDoc = {
  title: "Shipping, Packaging & Returns",
  intro: "At Alam Al-Crystal we make sure every piece reaches you intact and exactly as you chose it. This page explains how we pack and ship your order, and when you can change, cancel or return it.",
  sections: [
    {
      heading: "Packaging",
      bullets: [
        "Glass, porcelain and crystal pieces are packed in sturdy, break-resistant packaging before they are handed to the shipping company.",
        "Every piece is inspected before packing to make sure it is intact and matches your order.",
      ],
    },
    {
      heading: "Delivery",
      bullets: [
        "We deliver to all Syrian governorates through trusted shipping companies.",
        "Shipping fees differ from one governorate to another; we tell you the fee and the expected delivery time on WhatsApp when your order is confirmed.",
        "Please make sure your name and address are correct; the store is not responsible for delays caused by incorrect details.",
      ],
    },
    {
      heading: "Payment",
      bullets: [
        "Cash on delivery, paid to the courier.",
        "Or a Sham Cash transfer before the order is handed to the shipping company.",
        "Shipping fees are not included in the product total and are added according to the governorate.",
      ],
    },
    {
      heading: "Changing or cancelling an order",
      highlight: true,
      bullets: [
        "Before the order is handed to the shipping company: you can change or cancel it free of charge. While it is “Under review” you can do this yourself from your order tracking link; once confirmed, contact us on WhatsApp.",
        "After the order is handed to the shipping company or while it is in transit: changes and cancellations are still possible, but the customer pays the shipping fees only — no other fees or penalties.",
      ],
    },
    {
      heading: "Returns",
      highlight: true,
      bullets: [
        "You can request a return within 3 days of the day you receive the shipment.",
        "For returns the customer pays the shipping fees only, and the full price of the returned pieces is refunded.",
        "Pieces must be unused, in their original condition, and in their original packaging where possible.",
        "To request a return, message us on WhatsApp with your invoice number (CRY-…) and photos of the pieces.",
      ],
    },
    {
      heading: "Broken or incorrect items",
      highlight: true,
      bullets: [
        "Check your shipment as soon as it arrives. If a piece is broken or different from what you ordered, photograph it with its packaging and send the photo on WhatsApp within a few hours of delivery.",
        "In that case we replace the piece or refund it, and the customer pays no shipping fees.",
        "If 24 hours pass after delivery without a photo of the broken piece, the order is considered received complete and intact, and the store is no longer responsible for any breakage.",
      ],
    },
  ],
};

const termsAr: PolicyDoc = {
  title: "الشروط والأحكام",
  intro: "باستخدامك موقع عالم الكريستال وإرسال طلب من خلاله، فإنك توافق على الشروط التالية.",
  sections: [
    {
      heading: "الأسعار والعملة",
      bullets: [
        "الأسعار محددة بالدولار الأمريكي، ويُعرض ما يعادلها بالليرة السورية حسب سعر الصرف المعتمد في المتجر.",
        "يُثبَّت سعر الصرف لحظة إرسال الطلب، ولا يتغير إجمالي طلبك بالليرة إذا تغيّر سعر الصرف لاحقاً.",
        "تُحسب أسعار الطلب دائماً من بيانات المتجر الرسمية؛ وفي حال وجود خطأ واضح في سعر منتج نتواصل معك قبل تأكيد الطلب.",
        "رسوم الشحن غير مشمولة في إجمالي المنتجات، وتختلف من محافظة لأخرى، ونبلغك بها عند تأكيد الطلب.",
      ],
    },
    {
      heading: "الطلب والتأكيد",
      bullets: [
        "عند إرسال الطلب يحصل على رقم فاتورة (CRY-…) ويصبح بحالة «قيد المراجعة».",
        "لا يُعدّ الطلب نهائياً إلا بعد تأكيده من المتجر عبر واتساب.",
        "الدفع عند الاستلام، أو بحوالة شام كاش قبل تسليم الطلب لشركة الشحن.",
        "يحق للمتجر الاعتذار عن طلب إذا نفدت كمية منتج أو تعذّر التوصيل، مع إبلاغك بذلك.",
      ],
    },
    {
      heading: "رابط تتبع الطلب",
      bullets: [
        "يصلك رابط خاص لتتبع طلبك وتعديله أو إلغائه ما دام قيد المراجعة.",
        "هذا الرابط شخصي؛ لا تشاركه مع أحد، فكل من يملكه يستطيع رؤية تفاصيل الطلب وتعديلها.",
      ],
    },
    {
      heading: "التعديل والإلغاء والإرجاع",
      highlight: true,
      bullets: [
        "التعديل أو الإلغاء قبل تسليم الطلب لشركة الشحن مجاني.",
        "التعديل أو الإلغاء بعد تسليم الطلب لشركة الشحن أو أثناء الشحن: يدفع الزبون رسوم الشحن فقط.",
        "الإرجاع خلال 3 أيام من يوم استلام الشحنة، ويدفع الزبون رسوم الشحن فقط.",
        "القطعة المكسورة: تُرسل صورتها خلال ساعات قليلة من الاستلام، وبعد 24 ساعة دون صورة يُعتبر الطلب مستلَماً كاملاً ويُخلي المتجر مسؤوليته.",
        "التفاصيل الكاملة في صفحة سياسة الشحن والتغليف والإرجاع.",
      ],
    },
    {
      heading: "المنتجات والصور",
      bullets: [
        "نحرص على أن تعكس الصور المنتجات بدقة، لكن قد تختلف الألوان قليلاً حسب الإضاءة وشاشة جهازك.",
        "القطع اليدوية والكريستال قد تحمل فروقات بسيطة طبيعية لا تُعدّ عيباً.",
      ],
    },
    {
      heading: "تعديل الشروط",
      paragraphs: ["قد نحدّث هذه الشروط من وقت لآخر، ويسري على كل طلب الشروطُ المنشورة وقت إرساله."],
    },
  ],
};

const termsEn: PolicyDoc = {
  title: "Terms & Conditions",
  intro: "By using the Alam Al-Crystal website and placing an order through it, you agree to the following terms.",
  sections: [
    {
      heading: "Prices and currency",
      bullets: [
        "Prices are set in US dollars, and the Syrian pound equivalent is shown using the store's exchange rate.",
        "The exchange rate is locked when you place your order; your total in SYP does not change if the rate changes later.",
        "Order prices are always calculated from the store's official data; if a product shows a clearly wrong price, we will contact you before confirming the order.",
        "Shipping fees are not included in the product total; they differ by governorate and we tell you the fee when the order is confirmed.",
      ],
    },
    {
      heading: "Orders and confirmation",
      bullets: [
        "When you place an order it receives an invoice number (CRY-…) and its status is “Under review”.",
        "An order is final only once the store confirms it on WhatsApp.",
        "Payment is cash on delivery, or a Sham Cash transfer before the order is handed to the shipping company.",
        "The store may decline an order if a product is out of stock or delivery is not possible, and will let you know.",
      ],
    },
    {
      heading: "Order tracking link",
      bullets: [
        "You receive a private link to track your order and change or cancel it while it is under review.",
        "This link is personal: do not share it, since anyone who has it can see and change the order details.",
      ],
    },
    {
      heading: "Changes, cancellations and returns",
      highlight: true,
      bullets: [
        "Changing or cancelling before the order is handed to the shipping company is free.",
        "Changing or cancelling after the order is handed to the shipping company or while in transit: the customer pays the shipping fees only.",
        "Returns are accepted within 3 days of receiving the shipment; the customer pays the shipping fees only.",
        "Broken pieces: send a photo within a few hours of delivery; after 24 hours without a photo the order is considered received complete and the store is no longer responsible.",
        "Full details are on the Shipping, Packaging & Returns page.",
      ],
    },
    {
      heading: "Products and photos",
      bullets: [
        "We make every effort for photos to reflect the products accurately, but colours may vary slightly with lighting and your screen.",
        "Handmade and crystal pieces can show small natural variations that are not defects.",
      ],
    },
    {
      heading: "Changes to these terms",
      paragraphs: ["We may update these terms from time to time; each order is governed by the terms published when it was placed."],
    },
  ],
};

const privacyAr: PolicyDoc = {
  title: "سياسة الخصوصية",
  intro: "نحترم خصوصيتك ونجمع أقل قدر ممكن من البيانات، فقط لإيصال طلبك إليك.",
  sections: [
    {
      heading: "البيانات التي نجمعها",
      bullets: [
        "عند الطلب: الاسم، المحافظة، العنوان التفصيلي، الملاحظات، ومحتوى الطلب.",
        "رقم هاتفك يظهر لنا فقط عندما تراسلنا عبر واتساب.",
        "لا نطلب إنشاء حساب ولا كلمة مرور، ولا نجمع بيانات بطاقات بنكية.",
      ],
    },
    {
      heading: "كيف نستخدمها",
      bullets: [
        "لتجهيز طلبك وتوصيله والتواصل معك بخصوصه.",
        "نشارك الاسم والعنوان مع شركة الشحن فقط بالقدر اللازم للتوصيل.",
        "لا نبيع بياناتك ولا نشاركها لأغراض إعلانية.",
      ],
    },
    {
      heading: "حماية بياناتك",
      bullets: [
        "تُحفظ الطلبات في قاعدة بيانات محمية، ولا يصل إليها إلا إدارة المتجر.",
        "يُخفى عنوانك التفصيلي من صفحة تتبع الطلب بعد تسليم الطلب أو إلغائه.",
        "رابط تتبع الطلب يحتوي رمزاً خاصاً بك؛ لا تشاركه مع أحد.",
      ],
    },
    {
      heading: "ملفات تعريف الارتباط والإحصائيات",
      bullets: [
        "نستخدم ملفات تعريف ارتباط وتخزيناً محلياً في متصفحك فقط لحفظ اللغة والعملة والسلة والمفضلة.",
        "نستخدم إحصائيات زيارات مجهولة الهوية لمعرفة عدد الزيارات والصفحات الأكثر مشاهدة، دون ملفات تتبّع إعلانية، ودون إرسال رمز تتبع طلبك.",
      ],
    },
    {
      heading: "حقوقك",
      paragraphs: [
        "يمكنك في أي وقت أن تطلب الاطلاع على بيانات طلباتك أو تصحيحها أو حذفها، بمراسلتنا عبر واتساب مع رقم الفاتورة. قد نحتفظ ببيانات الطلب المكتمل للمدة اللازمة لمتابعة الإرجاع أو الضمان.",
      ],
    },
  ],
};

const privacyEn: PolicyDoc = {
  title: "Privacy Policy",
  intro: "We respect your privacy and collect as little data as possible — only what we need to deliver your order.",
  sections: [
    {
      heading: "What we collect",
      bullets: [
        "When you order: your name, governorate, detailed address, notes and the order contents.",
        "We see your phone number only when you message us on WhatsApp.",
        "We never ask you to create an account or a password, and we do not collect card details.",
      ],
    },
    {
      heading: "How we use it",
      bullets: [
        "To prepare and deliver your order and to contact you about it.",
        "We share your name and address with the shipping company only as needed for delivery.",
        "We never sell your data or share it for advertising.",
      ],
    },
    {
      heading: "How we protect it",
      bullets: [
        "Orders are stored in a protected database that only the store's management can access.",
        "Your detailed address is hidden from the order tracking page once the order is delivered or cancelled.",
        "Your order tracking link contains a private code; do not share it.",
      ],
    },
    {
      heading: "Cookies and analytics",
      bullets: [
        "We use cookies and local storage in your browser only to remember your language, currency, cart and wishlist.",
        "We use anonymous visit statistics to count visits and popular pages, with no advertising trackers, and your order tracking code is never sent.",
      ],
    },
    {
      heading: "Your rights",
      paragraphs: [
        "You can ask at any time to see, correct or delete your order data by messaging us on WhatsApp with your invoice number. We may keep completed order data for as long as needed to handle returns or warranty.",
      ],
    },
  ],
};

export const POLICIES: Record<PolicyPage, Record<Locale, PolicyDoc>> = {
  "shipping-returns": { ar: shippingAr, en: shippingEn },
  terms: { ar: termsAr, en: termsEn },
  privacy: { ar: privacyAr, en: privacyEn },
};

export const isPolicyPage = (v: string): v is PolicyPage => (POLICY_PAGES as readonly string[]).includes(v);
