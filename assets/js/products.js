/* SAMPLE DATA ONLY — not real inventory, prices or specifications.
   Replace this array with data from the store at integration time.
   added: higher is newer. sold: higher sells better (both are demo ranks). */
window.ANGKEA_PRODUCTS = [
  ["blue-harmony-bracelet","Blue Harmony Bracelet",32,null,"Bracelets","Natural Stone","Blue",true,["best"],9,98],
  ["purple-dream-bracelet","Purple Dream Bracelet",34,null,"Bracelets","Natural Stone","Purple",true,["new"],15,61],
  ["black-onyx-bracelet","Black Onyx Bracelet",29,36,"Bracelets","Natural Stone","Black",true,["sale","best"],4,90],
  ["green-aventurine-bracelet","Green Aventurine Bracelet",31,null,"Bracelets","Natural Stone","Green",true,["new","best"],16,84],
  ["natural-pearl-necklace","Natural Pearl Necklace",68,null,"Necklaces","Pearl","White",true,["new","best"],14,77],
  ["spectrolite-bracelet","Spectrolite Bracelet",42,null,"Bracelets","Natural Stone","Green",true,["new"],13,45],
  ["natural-stone-bracelet","Natural Stone Bracelet",28,35,"Bracelets","Natural Stone","Multi-color",true,["sale"],3,70],
  ["minimalist-necklace","Minimalist Necklace",39,null,"Necklaces","Stainless Steel","White",true,["best"],8,73],
  ["aventurine-drop-earrings","Aventurine Drop Earrings",26,null,"Earrings","Natural Stone","Green",true,["new"],12,38],
  ["pearl-drop-earrings","Pearl Drop Earrings",36,null,"Earrings","Pearl","White",true,["best"],7,88],
  ["onyx-stud-earrings","Onyx Stud Earrings",22,28,"Earrings","Natural Stone","Black",true,["sale"],5,52],
  ["amethyst-solitaire-ring","Amethyst Solitaire Ring",48,null,"Rings","Other","Purple",true,[],10,41],
  ["steel-band-ring","Steel Band Ring Set",24,null,"Rings","Stainless Steel","White",true,[],6,66],
  ["blue-stone-ring","Blue Stone Ring",46,null,"Rings","Other","Blue",false,[],2,33],
  ["howlite-bracelet","Howlite Bracelet",27,null,"Bracelets","Natural Stone","White",false,[],1,29],
  ["aventurine-pendant","Aventurine Pendant Necklace",44,55,"Necklaces","Natural Stone","Green",true,["sale"],11,57]
].map(([id,name,price,compareAt,category,material,color,inStock,tags,added,sold]) => ({
  id,name,price,compareAt,category,material,color,inStock,tags,added,sold,
  image:`assets/images/products/${id}.jpg`,
  imageAlt:`assets/images/products/${id}-detail.jpg`,
  alt:`${name}, ${material.toLowerCase()} ${category.toLowerCase().replace(/s$/,"")} in ${color.toLowerCase()}`
}));
