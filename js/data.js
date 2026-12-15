/**
 * SpiceCraft — Menu Catalog, Categories, Coupons & Reviews Data
 * Pure Vanilla JS global namespace (window.SpiceCraftData)
 */

window.SpiceCraftData = (function () {
  const CATEGORIES = [
    {
      id: 'Biryani',
      name: 'Biryani',
      tagline: 'Slow-cooked dum classics',
      image: 'assets/images/biryani-chicken.jpg'
    },
    {
      id: 'Pizza',
      name: 'Pizza',
      tagline: 'Wood-fired artisan crusts',
      image: 'assets/images/pizza-paneer.jpg'
    },
    {
      id: 'Burgers',
      name: 'Burgers',
      tagline: 'Juicy stacked brioche',
      image: 'assets/images/burger-chicken.jpg'
    },
    {
      id: 'Chinese',
      name: 'Chinese',
      tagline: 'Wok-tossed Indo-Asian',
      image: 'assets/images/chinese-noodles.jpg'
    },
    {
      id: 'Starters',
      name: 'Starters',
      tagline: 'Char-grilled & crispy bites',
      image: 'assets/images/starter-paneer-tikka.jpg'
    },
    {
      id: 'Desserts',
      name: 'Desserts',
      tagline: 'Artisanal sweet finishes',
      image: 'assets/images/dessert-gulab-jamun.svg'
    },
    {
      id: 'Beverages',
      name: 'Beverages',
      tagline: 'Chilled craft coolers',
      image: 'assets/images/beverage-mango-lassi.svg'
    }
  ];

  const MENU_ITEMS = [
    // ==================== BIRYANI ====================
    {
      id: 1,
      name: 'Hyderabadi Chicken Dum Biryani',
      category: 'Biryani',
      diet: 'non-veg',
      price: 329,
      rating: 4.9,
      reviewsCount: 418,
      popularity: 99,
      prepTime: '25-30 mins',
      calories: '680 kcal',
      serving: 'Serves 1-2',
      featured: true,
      bestseller: true,
      image: 'assets/images/biryani-chicken.jpg',
      shortDesc: 'Aged basmati rice layered with saffron, mint, and succulent spiced chicken slow-cooked on dum.',
      description: 'Our signature Hyderabadi Chicken Dum Biryani is crafted using extra-long aged basmati rice infused with Kashmiri saffron milk, caramelized birista onions, fresh pudina, and tender chicken marinated for 12 hours in stone-ground spices. Served piping hot with roasted garlic raita and salan.',
      ingredients: ['Aged Basmati Rice', 'Marinated Chicken', 'Kashmiri Saffron', 'Fresh Mint & Coriander', 'Caramelized Onions', 'Pure Ghee']
    },
    {
      id: 2,
      name: 'Royal Paneer Tikka Biryani',
      category: 'Biryani',
      diet: 'veg',
      price: 289,
      rating: 4.7,
      reviewsCount: 274,
      popularity: 91,
      prepTime: '20-25 mins',
      calories: '590 kcal',
      serving: 'Serves 1-2',
      featured: true,
      bestseller: true,
      image: 'assets/images/biryani-paneer.jpg',
      shortDesc: 'Char-grilled malai paneer cubes layered with fragrant saffron rice, whole spices, and mint raita.',
      description: 'Soft cottage cheese cubes marinated in smoked hung curd and roasted cumin are tandoor-charred and folded into aromatic saffron-tinted basmati rice. Finished with rose water, golden cashews, and crispy shallots for a rich vegetarian feast.',
      ingredients: ['Malai Paneer', 'Basmati Rice', 'Hung Curd', 'Saffron Strands', 'Roasted Cashews', 'Mint Raita']
    },
    {
      id: 3,
      name: 'Awadhi Mutton Dum Biryani',
      category: 'Biryani',
      diet: 'non-veg',
      price: 399,
      rating: 4.8,
      reviewsCount: 312,
      popularity: 94,
      prepTime: '30-35 mins',
      calories: '740 kcal',
      serving: 'Serves 1-2',
      featured: false,
      bestseller: true,
      image: 'assets/images/biryani-mutton.jpg',
      shortDesc: 'Melt-in-mouth Lucknowi mutton shanks sealed in saffron rice with kewra essence and ghee.',
      description: 'Inspired by royal Awadhi kitchens, bone-in goat cuts are slow-braised in a velvety yakhni broth before being sealed with fragrant basmati rice, nutmeg, mace, and kewra water. Every spoonful delivers deep aroma without overwhelming heat.',
      ingredients: ['Tender Mutton', 'Yakhni Broth', 'Basmati Rice', 'Kewra Essence', 'Saffron & Cardamom', 'Clarified Butter']
    },
    {
      id: 4,
      name: 'Subz Zafrani Veg Biryani',
      category: 'Biryani',
      diet: 'veg',
      price: 249,
      rating: 4.5,
      reviewsCount: 165,
      popularity: 79,
      prepTime: '20-25 mins',
      calories: '510 kcal',
      serving: 'Serves 1-2',
      featured: false,
      bestseller: false,
      image: 'assets/images/biryani-veg.jpg',
      shortDesc: 'Garden-fresh vegetables, green peas, and toasted almonds cooked in aromatic dum spices.',
      description: 'A vibrant medley of French beans, baby potatoes, carrots, cauliflower florets, and sweet green peas simmered in a rich saffron-cardamom masala and steamed with long-grain basmati rice. Paired with chilled cucumber boondi raita.',
      ingredients: ['Seasonal Vegetables', 'Basmati Rice', 'Toasted Almonds', 'Saffron', 'Whole Garam Masala', 'Cucumber Raita']
    },

    // ==================== PIZZA ====================
    {
      id: 5,
      name: 'Tandoori Paneer Supreme Pizza',
      category: 'Pizza',
      diet: 'veg',
      price: 349,
      rating: 4.8,
      reviewsCount: 356,
      popularity: 96,
      prepTime: '20-25 mins',
      calories: '640 kcal',
      serving: '10-inch (6 slices)',
      featured: true,
      bestseller: true,
      image: 'assets/images/pizza-paneer.jpg',
      shortDesc: 'Wood-fired sourdough crust topped with smoky tandoori paneer, crisp peppers, and mozzarella.',
      description: 'Hand-stretched 48-hour fermented dough baked on volcanic stone with tangy makhani-tomato sauce, smoky tandoor-roasted paneer cubes, red paprika, crunchy bell peppers, red onions, and 100% real mozzarella cheese.',
      ingredients: ['Sourdough Crust', 'Tandoori Paneer', 'Mozzarella Cheese', 'Bell Peppers', 'Makhani Tomato Base', 'Fresh Coriander']
    },
    {
      id: 6,
      name: 'Smoked Pepperoni & Basil Pizza',
      category: 'Pizza',
      diet: 'non-veg',
      price: 419,
      rating: 4.9,
      reviewsCount: 298,
      popularity: 95,
      prepTime: '20-25 mins',
      calories: '710 kcal',
      serving: '10-inch (6 slices)',
      featured: true,
      bestseller: true,
      image: 'assets/images/pizza-pepperoni.jpg',
      shortDesc: 'Crispy blistered crust loaded with double smoked chicken pepperoni, aged mozzarella, and basil.',
      description: 'An artisanal classic featuring slow-simmered San Marzano style tomato sauce, pulled fresh mozzarella, generously layered smoked pepperoni slices that curl and crisp in our high-heat deck oven, and a drizzle of chilli-garlic olive oil.',
      ingredients: ['Artisan Pizza Dough', 'Smoked Pepperoni', 'San Marzano Tomato', 'Mozzarella', 'Sweet Basil', 'Extra Virgin Olive Oil']
    },
    {
      id: 7,
      name: 'Classic Margherita Di Bufala',
      category: 'Pizza',
      diet: 'veg',
      price: 279,
      rating: 4.6,
      reviewsCount: 210,
      popularity: 85,
      prepTime: '18-22 mins',
      calories: '540 kcal',
      serving: '10-inch (6 slices)',
      featured: false,
      bestseller: false,
      image: 'assets/images/pizza-margherita.jpg',
      shortDesc: 'Fresh buffalo mozzarella rounds, crushed vine tomatoes, extra virgin olive oil, and basil leaves.',
      description: 'Simplicity done to perfection. Crisp airy crust layered with bright crushed tomato sauce, creamy medallions of fresh mozzarella, sea salt flakes, and hand-torn sweet basil finished with cold-pressed olive oil.',
      ingredients: ['Hand-Tossed Dough', 'Buffalo Mozzarella', 'Crushed Vine Tomatoes', 'Fresh Basil', 'Olive Oil', 'Sea Salt']
    },
    {
      id: 8,
      name: 'Peri-Peri Chicken Overload Pizza',
      category: 'Pizza',
      diet: 'non-veg',
      price: 389,
      rating: 4.7,
      reviewsCount: 243,
      popularity: 89,
      prepTime: '22-26 mins',
      calories: '690 kcal',
      serving: '10-inch (6 slices)',
      featured: false,
      bestseller: false,
      image: 'assets/images/pizza-chicken.jpg',
      shortDesc: 'Fiery peri-peri grilled chicken, pickled jalapenos, sweet golden corn, and cheddar-mozzarella.',
      description: 'Packed with bold flavor in every slice—flame-grilled chicken breast tossed in house-made African bird’s eye peri-peri glaze, topped with sweet corn kernels, tangy jalapenos, caramelized onions, and dual cheddar-mozzarella blend.',
      ingredients: ['Peri-Peri Chicken', 'Cheddar & Mozzarella', 'Jalapenos', 'Sweet Corn', 'Red Onions', 'Garlic Herb Sauce']
    },

    // ==================== BURGERS ====================
    {
      id: 9,
      name: 'Crispy Nashville Chicken Burger',
      category: 'Burgers',
      diet: 'non-veg',
      price: 249,
      rating: 4.8,
      reviewsCount: 389,
      popularity: 97,
      prepTime: '15-20 mins',
      calories: '610 kcal',
      serving: '1 Burger + Pickles',
      featured: true,
      bestseller: true,
      image: 'assets/images/burger-chicken.jpg',
      shortDesc: 'Buttermilk-brined crispy chicken thigh, spicy Nashville glaze, slaw, and toasted brioche bun.',
      description: 'Extra-crunchy buttermilk-fried chicken thigh brushed with spiced cayenne-paprika glaze, layered with house dill pickles, creamy garlic aioli, and crisp iceberg slaw inside a butter-toasted artisanal brioche bun.',
      ingredients: ['Crispy Chicken Thigh', 'Toasted Brioche Bun', 'Nashville Spice Oil', 'Dill Pickles', 'Crunchy Slaw', 'Garlic Aioli']
    },
    {
      id: 10,
      name: 'Truffle Mushroom & Cheese Smash Burger',
      category: 'Burgers',
      diet: 'veg',
      price: 219,
      rating: 4.6,
      reviewsCount: 192,
      popularity: 84,
      prepTime: '15-18 mins',
      calories: '530 kcal',
      serving: '1 Burger',
      featured: false,
      bestseller: false,
      image: 'assets/images/burger-veg.jpg',
      shortDesc: 'Crisp herb-potato & edamame patty topped with truffle-butter cremini mushrooms and cheddar.',
      description: 'A gourmet vegetarian indulgence featuring a seared vegetable-protein patty crowned with roasted garlic cremini mushrooms, melted aged cheddar cheese, caramelized onions, and truffle mayo on a soft potato brioche.',
      ingredients: ['Herb Veg Patty', 'Cremini Mushrooms', 'Aged Cheddar', 'Truffle Mayo', 'Caramelized Onions', 'Potato Brioche']
    },
    {
      id: 11,
      name: 'Double Ember Lamb Burger',
      category: 'Burgers',
      diet: 'non-veg',
      price: 299,
      rating: 4.7,
      reviewsCount: 221,
      popularity: 88,
      prepTime: '18-22 mins',
      calories: '690 kcal',
      serving: '1 Double Burger',
      featured: false,
      bestseller: false,
      image: 'assets/images/burger-lamb.jpg',
      shortDesc: 'Twin smashed spiced lamb patties, double cheddar, smoky chipotle sauce, and crispy onion rings.',
      description: 'Two juicy griddle-smashed minced lamb patties seasoned with black pepper and rosemary, stacked with double melted cheddar slices, smoky chipotle barbecue glaze, crunchy golden onion rings, and vine tomatoes.',
      ingredients: ['Double Lamb Patties', 'Double Cheddar', 'Chipotle Sauce', 'Crispy Onion Rings', 'Brioche Bun', 'Romaine Lettuce']
    },

    // ==================== CHINESE ====================
    {
      id: 12,
      name: 'Szechuan Hakka Noodles',
      category: 'Chinese',
      diet: 'veg',
      price: 219,
      rating: 4.6,
      reviewsCount: 267,
      popularity: 90,
      prepTime: '15-20 mins',
      calories: '490 kcal',
      serving: '550g Bowl',
      featured: true,
      bestseller: true,
      image: 'assets/images/chinese-noodles.jpg',
      shortDesc: 'High-flame wok-tossed noodles with crisp bok choy, bell peppers, and house Szechuan chilli oil.',
      description: 'Authentic smoky wok-hei noodles tossed over roaring flames with julienned carrots, cabbage, spring onions, bell peppers, and crunchy toasted sesame seeds in our aromatic roasted garlic Szechuan sauce.',
      ingredients: ['Artisan Noodles', 'Szechuan Chilli Oil', 'Bell Peppers', 'Spring Onions', 'Light Soy', 'Toasted Sesame']
    },
    {
      id: 13,
      name: 'Chilli Garlic Chicken Fried Rice',
      category: 'Chinese',
      diet: 'non-veg',
      price: 259,
      rating: 4.7,
      reviewsCount: 231,
      popularity: 87,
      prepTime: '15-20 mins',
      calories: '580 kcal',
      serving: '550g Bowl',
      featured: false,
      bestseller: false,
      image: 'assets/images/chinese-fried-rice.svg',
      shortDesc: 'Fragrant jasmine rice wok-fried with tender chicken, burnt garlic, egg, and scallions.',
      description: 'Long-grain jasmine rice tossed at high temperature with juicy diced chicken, scrambled egg ribbons, golden crispy burnt garlic chips, red chillies, and fresh scallion greens for bold Indo-Chinese comfort.',
      ingredients: ['Jasmine Rice', 'Diced Chicken', 'Crispy Burnt Garlic', 'Farm Egg', 'Scallions', 'Chilli Soy Glaze']
    },
    {
      id: 14,
      name: 'Crispy Veg Manchurian Gravy',
      category: 'Chinese',
      diet: 'veg',
      price: 229,
      rating: 4.5,
      reviewsCount: 184,
      popularity: 82,
      prepTime: '15-20 mins',
      calories: '460 kcal',
      serving: '8 Pieces + Gravy',
      featured: false,
      bestseller: false,
      image: 'assets/images/chinese-manchurian.svg',
      shortDesc: 'Golden vegetable dumplings simmered in glossy ginger-garlic soy coriander gravy.',
      description: 'Hand-rolled finely minced cabbage, carrot, and French bean dumplings fried until crisp and glazed in a rich, savory ginger-garlic soy reduction flecked with fresh coriander stems and spring onions.',
      ingredients: ['Vegetable Dumplings', 'Ginger & Garlic', 'Dark Soy Sauce', 'Green Chillies', 'Coriander Stems', 'Spring Onions']
    },
    {
      id: 15,
      name: 'Kung Pao Chicken Bowl',
      category: 'Chinese',
      diet: 'non-veg',
      price: 289,
      rating: 4.8,
      reviewsCount: 215,
      popularity: 92,
      prepTime: '18-22 mins',
      calories: '610 kcal',
      serving: 'Full Meal Bowl',
      featured: false,
      bestseller: false,
      image: 'assets/images/chinese-kung-pao.svg',
      shortDesc: 'Wok-seared chicken glazed in sweet-spicy Kung Pao sauce with roasted peanuts over steamed rice.',
      description: 'Succulent chicken morsels stir-fried with dried red chillies, crunchy roasted peanuts, diced zucchini, and bell peppers in a tangy balsamic-soy glaze. Served alongside fluffy steamed jasmine rice.',
      ingredients: ['Stir-Fried Chicken', 'Roasted Peanuts', 'Dried Red Chillies', 'Bell Peppers', 'Kung Pao Glaze', 'Steamed Rice']
    },

    // ==================== STARTERS ====================
    {
      id: 16,
      name: 'Smoky Paneer Tikka Platter',
      category: 'Starters',
      diet: 'veg',
      price: 269,
      rating: 4.8,
      reviewsCount: 304,
      popularity: 93,
      prepTime: '15-20 mins',
      calories: '440 kcal',
      serving: '6 Skewered Cubes',
      featured: true,
      bestseller: true,
      image: 'assets/images/starter-paneer-tikka.jpg',
      shortDesc: 'Charcoal-grilled cottage cheese marinated in Kashmiri chilli yogurt, served with mint chutney.',
      description: 'Thick cuts of fresh malai paneer marinated in Kashmiri red chilli, roasted gram flour, ajwain, and strained curd, skewered with crunchy onions and capsicum, then blistered in a clay tandoor.',
      ingredients: ['Malai Paneer', 'Kashmiri Red Chilli', 'Strained Yogurt', 'Capsicum & Onion', 'Chaat Masala', 'Mint Chutney']
    },
    {
      id: 17,
      name: 'Amritsari Chicken Malai Tikka',
      category: 'Starters',
      diet: 'non-veg',
      price: 299,
      rating: 4.9,
      reviewsCount: 339,
      popularity: 95,
      prepTime: '18-22 mins',
      calories: '480 kcal',
      serving: '6 Pieces',
      featured: true,
      bestseller: true,
      image: 'assets/images/starter-chicken-tikka.svg',
      shortDesc: 'Velvety cream, cashew, and green cardamom marinated chicken morsels roasted over live charcoal.',
      description: 'Boneless chicken thigh pieces steeped in a silky marinade of fresh cream, cashew paste, aged cheddar, white pepper, and green cardamom, charred until smoky and juicy. Served with pickled onions and mint dip.',
      ingredients: ['Boneless Chicken', 'Fresh Cream', 'Cashew Paste', 'Green Cardamom', 'White Pepper', 'Lemon & Mint Dip']
    },
    {
      id: 18,
      name: 'Loaded Peri-Peri Masala Fries',
      category: 'Starters',
      diet: 'veg',
      price: 159,
      rating: 4.5,
      reviewsCount: 198,
      popularity: 81,
      prepTime: '10-14 mins',
      calories: '420 kcal',
      serving: 'Regular Shareable',
      featured: false,
      bestseller: false,
      image: 'assets/images/starter-fries.svg',
      shortDesc: 'Double-fried skin-on potato fries dusted in smoky peri-peri spice with warm cheddar drizzle.',
      description: 'Golden double-cooked crisp skin-on fries tossed immediately out of the fryer with tangy peri-peri masala and finished with warm melted cheese sauce, pickled jalapenos, and scallions.',
      ingredients: ['Russet Potatoes', 'Peri-Peri Spice', 'Warm Cheese Sauce', 'Pickled Jalapenos', 'Chives']
    },

    // ==================== DESSERTS ====================
    {
      id: 19,
      name: 'Warm Gulab Jamun with Rabri',
      category: 'Desserts',
      diet: 'veg',
      price: 149,
      rating: 4.9,
      reviewsCount: 412,
      popularity: 98,
      prepTime: '10-12 mins',
      calories: '390 kcal',
      serving: '2 Jamuns + Rabri',
      featured: true,
      bestseller: true,
      image: 'assets/images/dessert-gulab-jamun.svg',
      shortDesc: 'Melt-in-mouth khoya dumplings soaked in rose-cardamom syrup over chilled saffron rabri.',
      description: 'Hand-rolled golden khoya and pistachio-stuffed gulab jamuns gently simmered in warm cardamom-rose sugar syrup, served over thickened slow-reduced saffron rabri topped with silvered almonds.',
      ingredients: ['Fresh Khoya', 'Saffron Rabri', 'Cardamom Syrup', 'Pistachios', 'Rose Petals', 'Slivered Almonds']
    },
    {
      id: 20,
      name: 'Belgian Dark Chocolate Lava Cake',
      category: 'Desserts',
      diet: 'veg',
      price: 179,
      rating: 4.8,
      reviewsCount: 287,
      popularity: 90,
      prepTime: '12-15 mins',
      calories: '430 kcal',
      serving: '1 Warm Cake',
      featured: false,
      bestseller: false,
      image: 'assets/images/dessert-lava-cake.svg',
      shortDesc: 'Warm decadent 70% dark chocolate sponge that opens to a molten ganache center.',
      description: 'Baked to order using rich 70% Belgian dark couverture chocolate. Crisp soufflé-like exterior gives way to an irresistibly warm, flowing chocolate ganache core dusted with cocoa.',
      ingredients: ['70% Belgian Chocolate', 'Cultured Butter', 'Vanilla Bean', 'Dutch Cocoa', 'Icing Sugar']
    },
    {
      id: 21,
      name: 'Saffron Pistachio Rasmalai',
      category: 'Desserts',
      diet: 'veg',
      price: 169,
      rating: 4.7,
      reviewsCount: 204,
      popularity: 86,
      prepTime: '10 mins',
      calories: '340 kcal',
      serving: '2 Pieces',
      featured: false,
      bestseller: false,
      image: 'assets/images/dessert-rasmalai.svg',
      shortDesc: 'Pillowy soft chenna discs steeped in chilled saffron-cardamom milk and crushed pistachios.',
      description: 'Delicate hand-kneaded cottage cheese medallions poached to airy lightness and chilled overnight in aromatic saffron-infused sweet milk garnished with Iranian pistachios and edible rose petals.',
      ingredients: ['Fresh Chenna', 'Saffron Milk', 'Green Cardamom', 'Iranian Pistachios', 'Dried Rose Petals']
    },

    // ==================== BEVERAGES ====================
    {
      id: 22,
      name: 'Artisan Mango Mint Lassi',
      category: 'Beverages',
      diet: 'veg',
      price: 119,
      rating: 4.7,
      reviewsCount: 245,
      popularity: 88,
      prepTime: '5-8 mins',
      calories: '240 kcal',
      serving: '350 ml Bottle',
      featured: false,
      bestseller: false,
      image: 'assets/images/beverage-mango-lassi.svg',
      shortDesc: 'Velvety Alphonso mango pulp churned with probiotic curd, cardamom, and fresh mint.',
      description: 'Blended fresh to order with ripe Ratnagiri Alphonso mangoes, creamy thick yogurt, a pinch of roasted cardamom, and crushed ice—a refreshing companion to spicy biryanis and tandoori platters.',
      ingredients: ['Alphonso Mango Pulp', 'Fresh Yogurt', 'Cardamom', 'Mint Leaf', 'Raw Honey']
    },
    {
      id: 23,
      name: 'Classic Cold Brewed Iced Coffee',
      category: 'Beverages',
      diet: 'veg',
      price: 139,
      rating: 4.6,
      reviewsCount: 219,
      popularity: 89,
      prepTime: '5-8 mins',
      calories: '180 kcal',
      serving: '350 ml Bottle',
      featured: false,
      bestseller: true,
      image: 'assets/images/beverage-iced-coffee.svg',
      shortDesc: '18-hour Chikmagalur Arabica cold brew shaken with chilled milk and dark caramel.',
      description: 'Single-origin 100% Arabica beans from Chikmagalur estates cold-steeped for 18 hours for zero bitterness, poured over crystal ice with velvety milk and a whisper of burnt caramel.',
      ingredients: ['Chikmagalur Arabica', 'Chilled Milk', 'Burnt Caramel', 'Crystal Ice']
    },
    {
      id: 24,
      name: 'Spiced Kokum & Mint Cooler',
      category: 'Beverages',
      diet: 'veg',
      price: 109,
      rating: 4.5,
      reviewsCount: 152,
      popularity: 80,
      prepTime: '5-8 mins',
      calories: '110 kcal',
      serving: '350 ml Bottle',
      featured: false,
      bestseller: false,
      image: 'assets/images/beverage-kokum-cooler.svg',
      shortDesc: 'Tangy coastal kokum reduction muddled with fresh mint, roasted cumin, and sparkling fizz.',
      description: 'A revitalizing coastal cooler combining sun-dried Konkan kokum syrup, toasted jeera, black salt, fresh lime wedges, bruised mint leaves, and crisp sparkling soda.',
      ingredients: ['Konkan Kokum Syrup', 'Fresh Mint', 'Roasted Cumin', 'Lime Juice', 'Sparkling Soda']
    }
  ];

  const COUPONS = {
    SPICE20: {
      code: 'SPICE20',
      type: 'percent',
      value: 20,
      maxDiscount: 150,
      minOrder: 399,
      description: '20% off (up to ₹150) on orders ₹399+'
    },
    WELCOME50: {
      code: 'WELCOME50',
      type: 'flat',
      value: 50,
      maxDiscount: 50,
      minOrder: 249,
      description: 'Flat ₹50 off on orders ₹249+'
    },
    FREEDEL: {
      code: 'FREEDEL',
      type: 'free_delivery',
      value: 0,
      maxDiscount: 40,
      minOrder: 0,
      description: 'Free delivery on any order'
    }
  };

  const REVIEWS = [
    {
      name: 'Aarav Mehta',
      role: 'Product Designer, Bengaluru',
      initials: 'AM',
      rating: 5,
      quote: 'The Hyderabadi Chicken Dum Biryani arrived piping hot in spill-proof copper-foil packaging. Authentic saffron aroma and generous portions every single time.'
    },
    {
      name: 'Priya Nair',
      role: 'Software Engineer, Hyderabad',
      initials: 'PN',
      rating: 5,
      quote: 'Ordering for late-night coding sprints is effortless. The Tandoori Paneer Pizza crust stays crisp and the Gulab Jamun with Rabri is unbeatable.'
    },
    {
      name: 'Rohan Kulkarni',
      role: 'MBA Student, Pune',
      initials: 'RK',
      rating: 5,
      quote: 'Cleanest food ordering interface I have used—love the instant Veg/Non-Veg filter, transparent pricing, and 25-minute average delivery.'
    }
  ];

  function getItemById(id) {
    return MENU_ITEMS.find(function (item) {
      return item.id === Number(id);
    }) || null;
  }

  function getRelatedItems(item, limit) {
    const maxItems = limit || 4;
    const sameCategory = MENU_ITEMS.filter(function (entry) {
      return entry.category === item.category && entry.id !== item.id;
    });
    if (sameCategory.length >= maxItems) {
      return sameCategory.slice(0, maxItems);
    }
    const others = MENU_ITEMS.filter(function (entry) {
      return entry.category !== item.category && entry.id !== item.id && entry.bestseller;
    });
    return sameCategory.concat(others).slice(0, maxItems);
  }

  return {
    CATEGORIES: CATEGORIES,
    MENU_ITEMS: MENU_ITEMS,
    COUPONS: COUPONS,
    REVIEWS: REVIEWS,
    getItemById: getItemById,
    getRelatedItems: getRelatedItems
  };
})();
