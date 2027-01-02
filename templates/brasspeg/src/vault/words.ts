/**
 * The words a password is made from: 1,024 plain ones, chosen for this template,
 * so picking one at random is worth ten coin flips.
 */
export const WORDS: readonly string[] = `
  acorn agate alcove alder almond alpaca amber anchor antler anvil apple
  apricot apron aqua arbor arch archway armchair aroma arrow aspen aster atlas
  attic auburn autumn awning badge bagel bakery balcony ballad bamboo banjo
  banner barley barn barrel basil basin basket baton bayou beacon beaker
  beanbag beaver bedrock beetle bellflower bellow bench berry bicycle billow
  birch birdbath biscuit bison blanket blazer blossom bluebell bluebird
  blueprint boat bobbin bogle bonfire bonnet bonsai bookcase bookend border
  bottle boulder bouquet bowler bracket bramble branch brass breadbox breeze
  briar brick bridge bridle brine brisk bronze brook broom bucket buckle
  buckwheat buggy bugle bulb bumper bundle burrow butter buttermilk button
  cabin cabinet cable cactus calico camellia camera camper campfire canal
  candle canoe canopy cantina canvas canyon capstan captain caramel caravan
  caraway cardigan cargo carousel carpet carrot cartoon cartwheel carver
  cashew castle catkin cedar celery cellar cello cement chalk chamomile
  chandler channel chapel charcoal chariot cheddar cherry chess chestnut chime
  chimney chipmunk chive chorus chowder cider cinder cinnamon circle citrus
  clamp clarinet clasp clay clementine clipper cloak clock cloudy clover coast
  cobalt cobbler cobweb cockle cocoa coconut coffee coil collar comb comet
  compass concert cone copper coral cork corner cornet cottage cotton
  cottonwood courier cousin cowbell coyote cradle cranberry crane crate crater
  crayon cream creek crescent cricket crimson crochet crocus crossing crouton
  crown crumb crystal cubby cubicle cuckoo cupboard currant curtain cushion
  cutlass cutlery cymbal cypress dahlia daisy damson dandelion dapple dawn
  decade delta denim depot desert dewdrop dinghy dipper dock doily dolphin
  domino donkey doorbell dormouse dory dove dragon dragonfly drawer dresser
  drift driftwood drizzle drum drumstick duckling dumpling dune dustpan eagle
  earthen easel echo eclair eggshell elbow elder elderberry elk elm ember
  embroider emerald engine envelope ermine estuary evening fabric fairway
  falcon farmhouse fathom feather fence fennel fern ferry fiddle fiddler
  fiesta fig filter finch firefly fishpond fjord flagon flame flamingo flannel
  flask flicker flint flock flotilla flour flute foghorn footpath forest forge
  fossil fountain foxglove freckle fresco frost fudge furrow gable galaxy
  galleon gallery galley gallop gander garden garlic garnet garnish gazebo
  geyser gherkin ginger gingham giraffe glacier glade glaze glider glimmer
  globe glove goblet goldfinch gondola goose gopher gosling gourd granite
  grape grapefruit gravel gravy greenhouse griddle grotto grove guava guitar
  gully gusto hacienda halibut hallway hammer hammock hamper handlebar
  handrail harbor harness harp harvest hatchet hawthorn haystack hazel
  hazelnut heather hedge hedgehog helmet herald heron hickory hillside hilltop
  hinge hive hollow holly homestead honey honeycomb hoof hopscotch horizon
  hornet horseshoe hostel hubcap humble hummus husky hyacinth ibis iceberg
  icicle igloo igneous iguana inch indigo inkstand inkwell inlet iris iron
  ironwood island ivory jackal jacket jaguar jamboree jasmine jelly jellybean
  jersey jetty jigsaw jingle jockey jodhpur journal jubilee jug juniper kayak
  kelp kennel kerchief kernel kettle keyhole kindle kingdom kingfisher kitchen
  kite kitten knapsack knoll koala kumquat lace lacquer ladder ladle lagoon
  lakeside lamppost lantana lantern larch larkspur lasso latch lather lattice
  laurel lavender lawn leaf leapfrog leather ledge lemon lemonade lentil
  leopard lettuce library lifeboat lighthouse lilac lily limestone linen
  linseed lintel lizard llama loaf lobster locket locust lodge loft longboat
  loom lotus lullaby lumber lunar lupin lychee lyric macaroon magnet magnolia
  magpie mainsail mallard mallet mammoth manatee mandolin mango mantle maple
  marble margin marigold marina mariner marlin marmalade marsh marzipan mascot
  mayfly meadow medal melody melon mercury mermaid mesa midday midnight milk
  millstone mimosa mineral mint mirror mistletoe mitten moat mocha molasses
  molehill monsoon moon moonlight moose morsel mosaic moss moth motor mountain
  muffin mulberry mushroom muslin mustard myrtle napkin nectar needle nephew
  nest nettle nickel nightcap nightfall noodle north notebook nougat
  nutcracker nutmeg oak oasis oatcake oatmeal oboe ocean octagon octave oilcan
  olive onion onyx opal orange orbit orchard orchid oregano organ oriole
  osprey otter ottoman outpost oval overcoat oxbow oyster paddle paddock
  paisley palace palm pancake panda pansy panther pantry papaya paper paprika
  papyrus parade parasol parcel parka parlor parrot parsley parsnip partridge
  passport pasture patch patio pavilion peach peacock peanut pear pebble pecan
  pelican pendant penguin pennant peony pepper peppercorn perch periwinkle
  petal pewee pewter phoenix piano piccolo pickle picnic pier pigeon pillar
  pillow pilot pinecone pinwheel pipit pistachio pitcher pivot planet plank
  plaster plateau platter plaza plover plowshare plum plume pocket poem polka
  pollen pomelo pond pony popcorn poplar poppy porcelain porch porridge portal
  porthole postbox postcard potato potter prairie present pretzel primrose
  prism propeller puddle puffin pulley pumice pumpkin puppet pushcart puzzle
  pyramid quail quarry quartz quay quicksand quill quilt quince quiver rabbit
  raccoon radar radish raft rafter rainbow raincoat raisin ranch raspberry
  raven ravine redwood reef reindeer relish rhubarb ribbon rickshaw ridge
  ripple river riverbank robin rocket rooster rosebud rosemary rowboat rudder
  ruffle rumble runway rustic saddle saffron sailboat sailor salmon sandal
  sandbar sandpiper sapling sapphire sardine satchel satin saucer savanna
  sawmill scallop scarf scarlet scooter scroll seagull seahorse seashell
  season seaweed sesame shadow shale shallot shamrock shelter shepherd sherbet
  shingle shoelace shortcake shovel shrub signal signpost silk silo silver
  siphon skein sketch skillet skipper skylark skylight slate sled sleigh
  slipper sloop smock snorkel snowball snowdrop snowflake soapstone socket
  sofa solar sonnet sorbet sorrel spade sparkler sparrow spatula spearmint
  spinach spindle spiral splash spool spoon sprig spruce squash squid stable
  stadium staple starfish starlight starling station steamboat steeple stencil
  stepladder stitch stool stork storm storybook stove straw stream strudel
  stucco sugar summit sundew sundial sunflower sunset swallow swan sweater
  swing sycamore syrup tabby tablet tadpole taffy tailor talon tambourine
  tandem tangerine tango tapestry tapioca tartan tavern teacup teapot teaspoon
  temple tempo tendril tennis terrace thatch thaw thicket thimble thistle
  thread thunder thyme ticket tidepool tiger timber tinsel toadstool toast
  toboggan toffee tollgate tomato topaz topsoil torch tortoise toucan towel
  tower towpath tractor trail trapeze treacle treble trellis tribute trolley
  trombone trout trowel truffle trumpet trundle tulip tundra tunic tunnel
  turnip turret turtle twig twilight twine ukulele umbrella unicorn upland
  valley vanilla vault velvet veranda vesper viaduct village vine vineyard
  violet violin viper vista volcano voyage waffle wagon walnut walrus warbler
  warden wardrobe waterfall wattle weasel weather weaver wharf wheat whisker
  whistle wicker widget willow windmill window winter wisteria wizard wombat
  wonder woodland wool wren wrench yarrow yeast yellow yodel yogurt yonder
  zebra zenith zephyr zigzag zinc zinnia zither
`
  .trim()
  .split(/\s+/);
