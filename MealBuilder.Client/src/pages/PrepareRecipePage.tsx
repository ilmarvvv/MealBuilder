import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { getApiErrorMessages } from '../api/getApiErrorMessages'
import { recipeApi } from '../api/recipeApi'
import type { Recipe, RecipeNutrition } from '../api/recipeApi'
import ErrorList from '../components/ErrorList'
import LoadingIndicator from '../components/LoadingIndicator'
import PrepareRecipeForm from '../components/PrepareRecipeForm'
import RecipeNutritionSummary from '../components/RecipeNutritionSummary'
import './PrepareRecipePage.css'

const numberFormatter = new Intl.NumberFormat('en', {
  maximumFractionDigits: 2,
})

function scaleNutrition(
  total: RecipeNutrition,
  factor: number,
): RecipeNutrition {
  return {
    calories: total.calories * factor,
    protein: total.protein * factor,
    fat: total.fat * factor,
    carbohydrates: total.carbohydrates * factor,
    sugars: total.sugars * factor,
    fiber: total.fiber * factor,
    salt: total.salt * factor,
  }
}

function isValidDateValue(value: string | null): value is string {
  if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const parsedDate = new Date(`${value}T00:00:00Z`)

  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value
  )
}

export default function PrepareRecipePage() {
  const { recipeId } = useParams()
  const parsedRecipeId = Number(recipeId)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedPlannerDate = searchParams.get('date')
  const openedFromPlanner = searchParams.get('returnTo') === 'planner'
  const plannerDate =
    openedFromPlanner && isValidDateValue(requestedPlannerDate)
      ? requestedPlannerDate
      : null
  const plannerPath =
    plannerDate === null ? null : `/planner?date=${plannerDate}`

  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [scaleFactor, setScaleFactor] = useState<number | null>(1)
  const [isLoading, setIsLoading] = useState(true)
  const [errors, setErrors] = useState<string[]>([])

  useEffect(() => {
    let isActive = true

    async function loadRecipe() {
      setIsLoading(true)
      setErrors([])
      setRecipe(null)
      setScaleFactor(1)

      if (!Number.isInteger(parsedRecipeId) || parsedRecipeId <= 0) {
        setErrors(['Recipe not found.'])
        setIsLoading(false)
        return
      }

      try {
        const loadedRecipe = await recipeApi.getById(parsedRecipeId)

        if (isActive) {
          setRecipe(loadedRecipe)
        }
      } catch (error) {
        if (isActive) {
          setErrors(getApiErrorMessages(error, 'Unable to load the Recipe.'))
        }
      } finally {
        if (isActive) {
          setIsLoading(false)
        }
      }
    }

    void loadRecipe()

    return () => {
      isActive = false
    }
  }, [parsedRecipeId])

  if (isLoading) {
    return <LoadingIndicator message="Loading Recipe..." />
  }

  if (errors.length > 0 || !recipe) {
    return (
      <section className="prepare-recipe-page">
        <Link to={plannerPath ?? '/library/recipes'}>
          &larr; {plannerPath === null ? 'Back to Recipes' : 'Back to Planner'}
        </Link>

        <ErrorList messages={errors} />
      </section>
    )
  }

  const recipeDetailsPath = `/library/recipes/${recipe.id}`
  const returnPath = plannerPath ?? recipeDetailsPath
  const returnLabel =
    plannerPath === null ? 'Back to Recipe' : 'Back to Planner'
  const numericScaleFactor = scaleFactor ?? 0
  const hasValidScaleFactor =
    Number.isFinite(numericScaleFactor) &&
    numericScaleFactor > 0 &&
    numericScaleFactor === Number(numericScaleFactor.toFixed(2)) &&
    Number.isFinite(recipe.servings * numericScaleFactor)

  const preparedPortions = hasValidScaleFactor
    ? Number((recipe.servings * numericScaleFactor).toFixed(2))
    : null

  const preparedNutrition = hasValidScaleFactor
    ? scaleNutrition(recipe.totalNutrition, numericScaleFactor)
    : null

  return (
    <section className="prepare-recipe-page">
      <Link className="prepare-recipe-page__back" to={returnPath}>
        &larr; {returnLabel}
      </Link>

      <header className="prepare-recipe-page__header">
        <h1>Prepare recipe</h1>
      </header>

      <div className="prepare-recipe-page__layout">
        <div className="prepare-recipe-page__sidebar">
          <aside className="prepare-recipe-page__snapshot">
            <div>
              <p className="prepare-recipe-page__eyebrow">Recipe snapshot</p>

              <h2>{recipe.name}</h2>
            </div>

            <p className="prepare-recipe-page__snapshot-meta">
              {preparedPortions === null
                ? '—'
                : numberFormatter.format(preparedPortions)}{' '}
              {preparedPortions === 1 ? 'portion' : 'portions'} ·{' '}
              {recipe.ingredients.length} ingredients
            </p>

            <section>
              <h3>Ingredients</h3>

              <ul className="prepare-recipe-page__ingredients">
                {recipe.ingredients.map((ingredient) => (
                  <li key={ingredient.ingredientId}>
                    <span>{ingredient.ingredientName}</span>

                    <strong>
                      {hasValidScaleFactor
                        ? `${numberFormatter.format(ingredient.grams * numericScaleFactor)} g`
                        : '—'}
                    </strong>
                  </li>
                ))}
              </ul>
            </section>
          </aside>

          <section className="prepare-recipe-page__nutrition">
            <h2>Nutrition</h2>

            {preparedNutrition === null ? (
              <p>
                Enter a valid multiplier to see the prepared batch nutrition.
              </p>
            ) : (
              <RecipeNutritionSummary
                total={preparedNutrition}
                perServing={recipe.nutritionPerServing}
                title="Nutrition"
                description="Nutrition for the prepared batch and one portion."
                totalTitle="Prepared Batch"
                perServingTitle="Per Portion"
                splitCarbsAndSugars
              />
            )}
          </section>
        </div>

        <PrepareRecipeForm
          recipe={recipe}
          initialDate={plannerDate ?? undefined}
          cancelPath={returnPath}
          scaleFactor={scaleFactor}
          onScaleFactorChange={setScaleFactor}
          onPrepared={(preparedRecipe) => {
            navigate(`/planner?date=${preparedRecipe.preparedDate}`, {
              replace: true,
            })
          }}
        />
      </div>
    </section>
  )
}
