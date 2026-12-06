using MealBuilder.Domain.Ingredients;
using MealBuilder.Domain.Recipes;

namespace MealBuilder.Domain.MealPlanning;

public sealed class PreparedRecipeIngredient
{
    public const int MaxNameLength = Ingredient.MaxNameLength;

    private PreparedRecipeIngredient()
    {
    }

    internal PreparedRecipeIngredient(
    RecipeIngredient recipeIngredient,
    decimal scaleFactor)
    {
        ArgumentNullException.ThrowIfNull(recipeIngredient);

        if (recipeIngredient.Ingredient is null)
        {
            throw new InvalidOperationException(
                "The source recipe ingredient must include its ingredient.");
        }

        var scaledGrams = recipeIngredient.Grams * scaleFactor;

        if (scaledGrams > RecipeIngredient.MaxGrams)
        {
            throw new ArgumentOutOfRangeException(
                nameof(scaleFactor),
                scaleFactor,
                $"Scaled ingredient amount cannot exceed {RecipeIngredient.MaxGrams} grams.");
        }

        var ingredient = recipeIngredient.Ingredient;
        var nutritionMultiplier = scaledGrams / 100m;

        NameSnapshot = NormalizeName(ingredient.Name);
        Grams = scaledGrams;
        Position = recipeIngredient.Position;

        Calories = ingredient.CaloriesPer100g * nutritionMultiplier;
        Protein = ingredient.ProteinPer100g * nutritionMultiplier;
        Fat = ingredient.FatPer100g * nutritionMultiplier;
        Carbohydrates =
            ingredient.CarbohydratesPer100g * nutritionMultiplier;
        Sugars = ingredient.SugarsPer100g * nutritionMultiplier;
        Fiber = ingredient.FiberPer100g * nutritionMultiplier;
        Salt = ingredient.SaltPer100g * nutritionMultiplier;
    }

    public int Id { get; private set; }

    public int PreparedRecipeId { get; private set; }

    public string NameSnapshot { get; private set; } =
        string.Empty;

    public decimal Grams { get; private set; }

    public int Position { get; private set; }

    public decimal Calories { get; private set; }

    public decimal Protein { get; private set; }

    public decimal Fat { get; private set; }

    public decimal Carbohydrates { get; private set; }

    public decimal Sugars { get; private set; }

    public decimal Fiber { get; private set; }

    public decimal Salt { get; private set; }

    private static string NormalizeName(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            throw new ArgumentException(
                "Ingredient snapshot name cannot be empty.",
                nameof(name));
        }

        var normalizedName = name.Trim();

        if (normalizedName.Length > MaxNameLength)
        {
            throw new ArgumentException(
                $"Ingredient snapshot name cannot exceed {MaxNameLength} characters.",
                nameof(name));
        }

        return normalizedName;
    }
}