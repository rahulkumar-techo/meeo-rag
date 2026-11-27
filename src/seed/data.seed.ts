export interface ProductSeed {
  sku: string;
  name: string;
  description: string;
  category: string;
  subcategory: string;
  brand: string;
  price: number;
  currency: string;
  stock_quantity: number;
  available: boolean;
  attributes: Record<string, unknown>;
  tags: string[];
  embedding_text: string;
}

export const productsSeedData: ProductSeed[] = [
  {
    sku: "MEEO-TSH-001",
    name: "Men's Classic Cotton T-Shirt",
    description: "A breathable everyday T-shirt made from soft cotton. Regular fit with a crew neck, suitable for casual outings and daily wear.",
    category: "Clothing",
    subcategory: "T-Shirts",
    brand: "UrbanThread",
    price: 499.0,
    currency: "INR",
    stock_quantity: 120,
    available: true,
    attributes: {
      color: "Black",
      size: ["S", "M", "L", "XL"],
      material: "Cotton",
      fit: "Regular"
    },
    tags: ["men", "casual", "cotton", "everyday", "breathable"],
    embedding_text: "Men's Classic Cotton T-Shirt. Breathable soft cotton everyday T-shirt, regular fit, crew neck, black, suitable for casual outings and daily wear."
  },
  {
    sku: "MEEO-SHO-002",
    name: "Lightweight Running Shoes",
    description: "Lightweight running shoes with cushioned soles and a breathable mesh upper. Designed for jogging, gym workouts, and daily walks.",
    category: "Footwear",
    subcategory: "Sports Shoes",
    brand: "StridePro",
    price: 1799.0,
    currency: "INR",
    stock_quantity: 45,
    available: true,
    attributes: {
      color: "Navy Blue",
      size: [7, 8, 9, 10, 11],
      material: "Mesh",
      sole: "EVA cushioning"
    },
    tags: ["running", "jogging", "gym", "walking", "lightweight", "cushioned"],
    embedding_text: "Lightweight navy blue running shoes with breathable mesh and cushioned EVA soles for jogging, gym workouts, running, and daily walking."
  },
  {
    sku: "MEEO-BAG-003",
    name: "Water-Resistant Laptop Backpack",
    description: "A practical backpack with a padded 15.6-inch laptop compartment, multiple organizer pockets, and water-resistant fabric for commuting or college.",
    category: "Bags",
    subcategory: "Backpacks",
    brand: "CarryMate",
    price: 1299.0,
    currency: "INR",
    stock_quantity: 32,
    available: true,
    attributes: {
      color: "Grey",
      capacity_liters: 22,
      laptop_size_inches: 15.6,
      material: "Water-resistant polyester"
    },
    tags: ["laptop", "college", "office", "commute", "backpack", "water-resistant"],
    embedding_text: "Grey 22-litre water-resistant laptop backpack with padded 15.6-inch laptop compartment and organizer pockets for college, office, and commuting."
  },
  {
    sku: "MEEO-HOM-004",
    name: "Stainless Steel Insulated Water Bottle",
    description: "A reusable stainless steel bottle with double-wall insulation to help keep drinks hot or cold. Leak-resistant lid and a 750 ml capacity.",
    category: "Home & Kitchen",
    subcategory: "Drinkware",
    brand: "DailySip",
    price: 699.0,
    currency: "INR",
    stock_quantity: 80,
    available: true,
    attributes: {
      color: "Silver",
      capacity_ml: 750,
      material: "Stainless steel",
      insulation: "Double-wall"
    },
    tags: ["water bottle", "reusable", "insulated", "hot", "cold", "travel"],
    embedding_text: "750 ml silver stainless steel insulated reusable water bottle with double-wall insulation and leak-resistant lid for hot or cold drinks and travel."
  },
  {
    sku: "MEEO-AUD-005",
    name: "Wireless Bluetooth Earbuds",
    description: "Compact wireless earbuds for music, calls, and commuting. Includes a charging case, touch controls, and a pocket-friendly design.",
    category: "Electronics",
    subcategory: "Audio",
    brand: "SoundNest",
    price: 1499.0,
    currency: "INR",
    stock_quantity: 25,
    available: true,
    attributes: {
      color: "White",
      connectivity: "Bluetooth",
      case_included: true,
      use_cases: ["music", "calls", "commuting"]
    },
    tags: ["earbuds", "wireless", "bluetooth", "music", "calls", "audio"],
    embedding_text: "White wireless Bluetooth earbuds with charging case and touch controls for listening to music, taking calls, and commuting."
  },
  {
    sku: "MEEO-KIT-006",
    name: "Non-Stick Frying Pan",
    description: "A 26 cm non-stick frying pan for everyday cooking. The easy-clean coating is suitable for preparing eggs, vegetables, and quick meals.",
    category: "Home & Kitchen",
    subcategory: "Cookware",
    brand: "CookEase",
    price: 899.0,
    currency: "INR",
    stock_quantity: 18,
    available: true,
    attributes: {
      diameter_cm: 26,
      coating: "Non-stick",
      cooktop_compatibility: ["Gas"],
      dishwasher_safe: false
    },
    tags: ["frying pan", "cookware", "non-stick", "kitchen", "easy-clean"],
    embedding_text: "26 cm non-stick frying pan for everyday cooking, easy to clean, useful for eggs, vegetables, and quick meals on a gas cooktop."
  },
  {
    "sku": "MEEO-SKN-007",
    name: "Daily Hydrating Face Moisturizer",
    description: "A lightweight daily face moisturizer designed to hydrate skin without a heavy feel. Suitable for use in a simple morning or evening skincare routine.",
    category: "Beauty & Personal Care",
    subcategory: "Skincare",
    brand: "PureRoutine",
    price: 349.0,
    currency: "INR",
    stock_quantity: 60,
    available: true,
    attributes: {
      volume_ml: 100,
      skin_type: ["normal", "dry"],
      texture: "Lightweight cream",
      fragrance_free: true
    },
    tags: ["moisturizer", "hydration", "skincare", "face cream", "daily care"],
    embedding_text: "100 ml lightweight fragrance-free face moisturizer for daily hydration, especially for normal and dry skin, suitable for morning or evening skincare."
  },
  {
    sku: "MEEO-BOO-008",
    name: "Beginner's Python Programming Guide",
    description: "An introductory programming book that explains Python fundamentals, variables, control flow, functions, and beginner-friendly coding exercises.",
    category: "Books",
    subcategory: "Technology",
    brand: "LearnWell Press",
    price: 599.0,
    currency: "INR",
    stock_quantity: 14,
    available: true,
    attributes: {
      format: "Paperback",
      language: "English",
      level: "Beginner",
      pages: 320
    },
    tags: ["python", "programming", "coding", "beginner", "education"],
    embedding_text: "Beginner-friendly paperback book teaching Python programming fundamentals, variables, control flow, functions, and coding exercises in English."
  },
  {
    sku: "MEEO-CLN-009",
    name: "Microfiber Cleaning Cloth Set",
    description: "A set of reusable microfiber cloths for cleaning screens, glasses, kitchen surfaces, and other household items with minimal lint.",
    category: "Home & Kitchen",
    subcategory: "Cleaning Supplies",
    brand: "NeatHome",
    price: 199.0,
    currency: "INR",
    stock_quantity: 0,
    available: false,
    attributes: {
      pack_size: 6,
      material: "Microfiber",
      color: "Mixed",
      reusable: true
    },
    tags: ["cleaning", "microfiber", "reusable", "household", "screen cloth"],
    embedding_text: "Six reusable microfiber cleaning cloths for screens, glasses, kitchen surfaces, and household cleaning with minimal lint. Currently out of stock."
  },
  {
    sku: "MEEO-WAT-010",
    name: "Everyday Analog Wristwatch",
    description: "A minimalist analog wristwatch with a simple dial, adjustable strap, and classic styling for everyday office or casual wear.",
    category: "Fashion Accessories",
    subcategory: "Watches",
    brand: "TimeCraft",
    price: 1199.0,
    currency: "INR",
    stock_quantity: 21,
    available: true,
    attributes: {
      color: "Brown",
      display: "Analog",
      strap_material: "Synthetic leather",
      water_resistance: "Splash resistant"
    },
    tags: ["watch", "analog", "office", "casual", "accessory"],
    embedding_text: "Minimalist brown analog wristwatch with adjustable synthetic leather strap for everyday office and casual wear."
  }
];
