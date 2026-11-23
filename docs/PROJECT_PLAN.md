# MealBuilder Project Plan

## Schema

Problem -> solution idea -> main entities -> main scenarios -> business rules. Implementation order is tracked in [ROADMAP.md](ROADMAP.md).

## 1. Problem: Why the Project Exists

I have many recipes, but they are inconvenient to change manually.

When I add, remove, or change ingredient quantities, I have to recalculate my nutrition table again: calories, protein, fiber, sugar, salt, and other nutrients. This takes a lot of time and can easily lead to mistakes.

Ingredient data also has to be searched for repeatedly: calories, protein, fiber, and other values per 100 g, per piece, or per milliliter. Because of this, creating or changing a recipe becomes slow.

Menu planning is another problem. I want to quickly build a menu from several recipes or individual products and immediately see total values for a day or for a selected period.

Portions and days are also inconvenient. If a dish is prepared for several portions or several days, I have to manually calculate values for one portion or one day.

In the future, I also want to track vitamins and other micronutrients, but storing and recalculating that data manually is even more difficult.

## 2. Solution Idea: How the Project Solves the Problem

Create a system that stores ingredients, recipes, prepared meals, and daily plans in one place.

The user will be able to add ingredients with nutrition values: calories, protein, fat, carbohydrates, sugars, fiber, and salt. In the current React migration scope, values are stored per 100 g.

Based on saved ingredients, the user can create recipes with an optional free-text Description for preparation notes. A recipe can include ingredients, and the user can add them, remove them, or change their quantities. Nested recipes are not part of the current REST API and React scope.

The system will automatically recalculate total recipe values after each ingredient change.

For recipes, the user will be able to specify the number of portions. The system will calculate values for the whole recipe and for one portion.

The user will be able to create a Prepared Recipe snapshot from a Recipe. Portions are planned automatically by default, but they may remain available and be allocated, adjusted, or moved manually.

Daily Plans can contain individual Ingredients or Prepared Recipe portions. The system will show daily and weekly nutrition values, compare daily calories with the user's saved target, and exclude empty or manually disabled days from weekly calculations.

The main idea is to save Ingredient and Recipe data once, then reuse it through Recipes, Prepared Recipes, and Daily Plans without manual recalculation.

## 3. Main Entities: What Objects Exist in the System

This section describes the current REST API and React application model. New entities and relationships will be defined in their relevant milestones before implementation.

Entity refinement template:

```md
### EntityName

Short description.

Responsibility:
- ...

Main data:
- ...

Relationships:
- ...

Notes:
- ...
```

### Ingredient

A reusable food or drink record with nutrition values. It can represent a basic cooking ingredient, a packaged product, a drink, or ready-to-eat purchased food. For example: chicken, rice, egg, olive oil, milk, Coca-Cola, or a store-bought burger.

Responsibility:

- store base nutrition values for a product
- provide reusable nutrition data for recipes and daily plans
- support direct use in daily plans without requiring a recipe
- provide shared built-in ingredients and private user-created ingredients

Main data:

- name
- calories per 100 g
- protein per 100 g
- fat per 100 g
- carbohydrates per 100 g
- sugars per 100 g
- fiber per 100 g
- salt per 100 g
- owner id for user-created ingredients
- built-in source name, source code, and source version

Relationships:

- can be used in many recipes through `RecipeIngredient`
- can be used directly in daily plans through `DailyPlanItem`
- a user-created ingredient belongs to one application user

Notes:

- values are stored per 100 g
- ingredient quantities in recipes and daily plans are entered in grams
- nutrition values are non-nullable and default to 0
- values cannot be negative
- calories per 100 g are limited to 0-900
- protein, fat, carbohydrates, sugars, fiber, and salt per 100 g are limited to 0-100
- sugars cannot exceed carbohydrates
- ingredient names do not have to be unique
- built-in ingredients are shared and read-only for regular users
- user-created ingredients are private to their owner

### Recipe

A dish, preparation, or reusable recipe that can be cooked and used again. For example: salad, sauce, chicken with rice, or filling.

Responsibility:

- store basic recipe information
- group ingredients into a reusable dish or preparation
- store an optional Description, including preparation notes
- provide a base for nutrition calculations, portions, and prepared meals

Main data:

- owner id
- name
- description
- servings

Relationships:

- has many `RecipeIngredient` records
- can be used to create many prepared meals

Notes:

- recipe nutrition values are calculated from its ingredients
- a recipe must contain at least one ingredient
- recipes in the current REST API belong to individual users; built-in Recipes are a Milestone 19 design decision
- the current REST API and React scope does not support a recipe inside another recipe
- the completed Razor Pages prototype may retain its legacy `RecipeComponent` implementation as a reference
- the current Recipe model has no structured cooking steps
- servings must be greater than 0

### RecipeIngredient

A connection between a recipe and an ingredient. It describes which ingredient is used in a recipe and in what quantity.

Responsibility:

- connect one recipe with one ingredient
- store how much of the ingredient is used in the recipe
- provide the ingredient weight used for recipe nutrition calculations

Main data:

- recipe id
- ingredient id
- grams

Relationships:

- belongs to one `Recipe`
- references one `Ingredient`

Notes:

- `grams` must be greater than 0
- all current REST API and React recipe calculations use grams
- initial piece-based input is a Milestone 19 design decision; broader unit support remains a Future Idea

### DailyPlan

A food plan for one specific date.

It allows the user to plan Prepared Recipes and individual Ingredients for a day and see the total nutrition values for that date.

Responsibility:

- represent one daily food plan
- group planned food items for a specific date
- provide the source for daily nutrition totals
- support calendar, weekly, and future monthly views

Main data:

- owner id
- date
- include in weekly summary

Relationships:

- has many `DailyPlanItem` records

Notes:

- one `DailyPlan` represents one specific date
- the same owner and date can have only one saved daily plan
- an empty date can be viewed from Calendar without immediately saving a record
- a daily plan is created only after the user adds its first item
- removing the last item also removes the empty saved daily plan
- nutrition totals are calculated from daily plan items and are not stored directly
- a non-empty daily plan is included in weekly calculations by default
- the user may exclude a non-empty daily plan from weekly calculations without deleting its data

### DailyPlanItem

A single planned food item inside a `DailyPlan`.

In the current UI, it represents either an individual Ingredient measured in grams or portions from a Prepared Recipe.

Responsibility:

- connect a daily plan with one planned food item
- store the planned amount for that item
- contribute nutrition values to the daily total

Main data:

- daily plan id
- item type
- ingredient id
- prepared recipe id
- portions
- grams
- planned time

Relationships:

- belongs to one `DailyPlan`
- can reference one `Ingredient`
- can reference one `PreparedRecipe`

Notes:

- `ItemType` determines which relationship and quantity field are used
- `ItemType` supports `Ingredient` and `PreparedRecipe`
- ingredient items use `IngredientId` and `Grams`
- ingredient item nutrition is calculated from the current live Ingredient values in the first version
- Prepared Recipe items use `PreparedRecipeId` and `Portions`
- planned time is optional; items are ordered by planned time with items without a time last
- item id provides deterministic ordering when planned times are equal
- fixed meal categories are outside the current scope
- the quantity must be greater than 0
- one item must reference only the entity required by its item type
- an Ingredient item may reference a built-in Ingredient or an Ingredient owned by the Daily Plan owner
- a Prepared Recipe item must reference a Prepared Recipe owned by the Daily Plan owner
- adding the same item type and food source with the same planned time increases the existing item amount instead of creating a duplicate
- the same food source with a different planned time remains a separate item
- changing planned time to match another item with the same type and food source combines their amounts and removes the duplicate

### PreparedRecipe

An immutable snapshot of a Recipe that represents one prepared set of portions.

For example, the user can create a `Burger` Recipe, review its copied contents, create a Prepared Recipe with 8 portions, and allocate those portions across consecutive Daily Plans.

Responsibility:

- represent a prepared copy of one Recipe
- preserve copied recipe contents and nutrition values as snapshot data
- store the prepared date and total portions
- track how many portions are allocated and how many remain

Main data:

- owner id
- nullable source recipe id
- recipe name snapshot
- prepared date
- total portions
- Prepared Recipe snapshot ingredients

Relationships:

- optionally references its source `Recipe` after creation
- has many `PreparedRecipeIngredient` snapshot records
- can be referenced by many `DailyPlanItem` records

Notes:

- changing the source Recipe does not silently change an existing Prepared Recipe snapshot
- a source Recipe is required when the Prepared Recipe is created and must belong to the same owner
- deleting the source Recipe sets `SourceRecipeId` to null without changing the Prepared Recipe snapshot, allocations, or nutrition totals
- the snapshot becomes immutable after the user confirms creation
- prepared date may be in the past, today, or the future and defines the earliest date on which portions may be allocated
- automatic planning start date and planned days are creation inputs, not stored Prepared Recipe fields
- automatic planning start date defaults to prepared date and cannot be earlier
- the user may create and allocate a future Prepared Recipe immediately, but no allocation may target a date before its prepared date
- the current React preparation form proposes allocations across consecutive dates automatically
- automatic planning distributes portions as evenly as possible with at most two decimal places
- any rounding remainder is assigned deterministically so allocations sum exactly to total portions
- the proposed allocation remains editable before confirmation
- allocated portions are calculated from Daily Plan Items that reference the Prepared Recipe
- available portions are calculated as total portions minus allocated portions
- total and allocated portions use decimals with at most two decimal places
- nutrition values are calculated from stored Prepared Recipe snapshot ingredients
- portions may remain unallocated through the API or after an existing allocation is reduced or removed, then be assigned to dates later
- allocated portions can be adjusted or moved between dates
- deleting a Prepared Recipe permanently deletes its snapshot ingredients and all Daily Plan Items that reference it
- the deletion requires a warning that shows how many planned items and dates will be affected
- the deletion is atomic, removes any Daily Plan left empty by the cascade, and recalculates affected daily and weekly totals
- deleting a Prepared Recipe does not delete its source Recipe

### Ownership and Authorization Rules

`PreparedRecipe` and `DailyPlan` records are private and belong to the current authenticated user.

The server derives `OwnerId` from the authenticated user and does not accept it from client requests.

A Prepared Recipe can be created only from a Recipe owned by the current user.

A Daily Plan Item may reference a built-in Ingredient, an Ingredient owned by the current user, or a Prepared Recipe owned by the current user.

Requests using another user's private entity id return `404 Not Found` without revealing that the entity exists.

Prepared Recipe cascade deletion can remove only snapshot and planning records owned by the same current user.

### PreparedRecipeIngredient

An immutable ingredient-level snapshot inside one `PreparedRecipe`.

Main data:

- prepared recipe id
- ingredient name snapshot
- grams
- position
- calories
- protein
- fat
- carbohydrates
- sugars
- fiber
- salt

Notes:

- nutrition values represent the contribution for the stored grams, not values per 100 g
- the source `IngredientId` is used during creation but is not stored on the snapshot
- changing or deleting the source Ingredient does not change an existing Prepared Recipe
- Prepared Recipe totals are calculated by summing its snapshot ingredients
- per-portion values are calculated as Prepared Recipe totals divided by total portions

## 4. Main Scenarios: What the User Can Do

This section describes the main user workflows. The exact UI and technical implementation may change later.

### Working With Ingredients

The user can view and reuse built-in ingredients.

The user can create, edit, and delete their own ingredients.

The user cannot edit or delete built-in ingredients or another user's ingredients.

The user can find built-in and personal ingredients and reuse them in a recipe or daily plan.

Different ingredients may have the same name because records are identified by id and ownership.

In the current React migration scope, all ingredient nutrition values are stored per 100 g and all ingredient quantities are entered in grams.

### Working With Recipes

The user can create a recipe.

The user can add ingredients to a recipe and specify their quantities.

The user can change an ingredient quantity in a recipe or remove an ingredient from a recipe.

The user can add an optional Description with preparation notes.

The user can start a new personal Recipe from a copy of an existing Recipe without changing the original.

The system automatically recalculates recipe nutrition values after changes.

The user can save a recipe and reuse it later.

### Working With Prepared Recipes

The user can create a prepared snapshot from a finished recipe.

The current React form proposes portion planning automatically. Portions returned from reduced or removed allocations remain available for later use.

The user can adjust allocated portions, move full or partial amounts to another date, or return portions to the available amount.

### Working With Portions and Planning

The user can specify how many portions a dish is split into.

The user can see nutrition values for one portion.

When preparing a Recipe, the user can review and adjust the automatically proposed allocation across a selected number of days.

Daily nutrition values are calculated from the portions and Ingredients allocated to that date.

### Working With Daily Plans

The user can open any date from Calendar and see an existing or empty daily plan.

The user can add Prepared Recipe portions or individual Ingredients to the selected day.

The system creates a saved daily plan only after the user adds an item or saves changes.

The user can see total calories, protein, fat, carbohydrates, sugars, fiber, and salt for the day.

The user can change planned quantities or remove items from the daily plan.

Full and partial moves preserve the source item's planned time. A destination item is combined only when both its food source and planned time match. Items with different planned times remain separate. The move is atomic, and the source Daily Plan is removed if a full move leaves it empty.

The user can exclude a non-empty day from weekly calculations without deleting its data.

### Searching and Reusing Data

The user can search saved ingredients or recipes.

The user can reuse the same ingredients in different recipes.

The user can reuse finished recipes by creating prepared meals.

## 5. Business Rules: What Must Always Be True

This section describes rules that the system must follow regardless of the UI or implementation details.

### Ingredient Rules

Each ingredient must have a name.

The ingredient name cannot be empty.

Ingredient names do not have to be unique, including within one user's private ingredients.

Ingredient nutrition values are stored as base values for future calculations.

Calories, protein, fat, carbohydrates, sugars, fiber, and salt are non-nullable and default to 0.

Calories, protein, fat, carbohydrates, sugars, fiber, and salt cannot be less than 0.

Values measured per 100 g should not exceed physically possible limits. Calories per 100 g cannot be more than 900. Protein, fat, carbohydrates, sugars, fiber, and salt cannot be more than 100 g per 100 g of product.

Sugars per 100 g cannot exceed carbohydrates per 100 g.

Each ingredient is either built-in or user-created.

Built-in ingredients are available to every authenticated user and are read-only for regular users.

User-created ingredients belong to one user, and only their owner can view or change them.

Every built-in ingredient must preserve its external source name, source code, and source version.

A missing source nutrition value must not be silently converted to 0 when built-in data is prepared.

### Unit and Input Rules

All ingredient nutrition values are stored per 100 g in the current React migration scope.

All ingredient quantities in recipes and daily plans are entered and calculated in grams.

Milliliter, piece, slice, and custom measurement input are not supported in the current React migration scope.

Initial piece-based input for generic foods is a Milestone 19 design decision; broader measurement conversions remain Future Ideas.

The quantity of a product in a recipe or menu must be greater than 0.

### Calculations

The main formula for calculating a nutrition value for a specific product weight is: calculated value = value per 100 g \* actual weight in grams / 100.

For example, if 100 g of chicken contains 23 g of protein and the recipe uses 250 g of chicken, the calculation is: protein = 23 \* 250 / 100 = 57.5 g.

Total recipe nutrition values are the sum of all ingredient values.

The system should not change base ingredient values while calculating recipes or daily plans.

### Recipes

Each recipe must have a name.

A recipe can contain many ingredients.

A recipe must contain at least one ingredient.

A recipe may have an optional free-text Description; structured cooking steps are not part of the current Recipe model.

The quantity of each ingredient in a recipe must be greater than 0.

The current REST API and React scope does not support nested recipes or `RecipeComponent` operations.

### Portion and Planning Rules

The number of portions must be greater than 0.

The number of planned days must be between 1 and 365 when automatic portion planning is enabled.

Automatic distribution must assign at least 0.01 portion to every generated day. The request is invalid when the selected number of days would produce a zero-portion allocation.

Values for one portion are calculated as total recipe values divided by the number of portions.

Daily values for a prepared meal are calculated from the portions allocated to that date.

### Daily Plans

One saved `DailyPlan` can exist for each date.

A Daily Plan can contain individual Ingredients or Prepared Recipes.

Direct Recipes must be converted into Prepared Recipes before they are added through the current UI.

The quantity of each daily plan item must be greater than 0.

A Prepared Recipe item cannot use more portions than remain available in that Prepared Recipe.

Moving Prepared Recipe portions between dates does not change the total allocated or available portions.

Removing a Daily Plan Item is persisted immediately. The client offers Undo for 5 seconds by re-adding the removed item with its original amount and planned time. Restoring Prepared Recipe portions succeeds only when enough portions remain available; otherwise the system returns a clear error. If removal deleted an empty Daily Plan, a successful Undo recreates that plan with the restored item.

Total daily plan values are the sum of all daily plan item values.

Opening an empty calendar date must not create a database record. The first item creates its Daily Plan, and removing the final item removes the empty saved plan.

### Weekly Summary Rules

A non-empty daily plan is included in weekly calculations by default.

The user can exclude a non-empty daily plan without deleting or changing its daily data.

Empty and manually excluded days do not contribute to weekly totals or averages.

The weekly average for each nutrition value is the included-day total divided by the number of included non-empty days.

The weekly summary must show how many of the seven days are included.

## Roadmap

Implementation milestones and Future Ideas are maintained in [ROADMAP.md](ROADMAP.md).
