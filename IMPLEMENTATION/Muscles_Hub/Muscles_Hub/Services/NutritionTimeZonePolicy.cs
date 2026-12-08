namespace Muscles_Hub.Services;

/// <summary>
/// Nutrition plan dates are calendar dates in a trainee's IANA timezone. Legacy profiles default to UTC.
/// Changing the timezone changes how the existing date-only plan boundaries are interpreted; it never shifts
/// or rewrites stored dates or UTC event timestamps.
/// </summary>
public static class NutritionTimeZonePolicy
{
    public const string DefaultTimeZoneId = "UTC";

    public static TimeZoneInfo Resolve(string? timeZoneId)
    {
        var id = string.IsNullOrWhiteSpace(timeZoneId) ? DefaultTimeZoneId : timeZoneId.Trim();
        var isIanaId = id == DefaultTimeZoneId || id.Contains('/')
            || TimeZoneInfo.TryConvertIanaIdToWindowsId(id, out _);
        if (!isIanaId)
            throw new ArgumentException("TimeZoneId must be a valid IANA timezone identifier (for example, Africa/Cairo or UTC).", nameof(timeZoneId));
        try { return TimeZoneInfo.FindSystemTimeZoneById(id); }
        catch (TimeZoneNotFoundException ex) { throw new ArgumentException("TimeZoneId is not recognized by the system IANA timezone database.", nameof(timeZoneId), ex); }
        catch (InvalidTimeZoneException ex) { throw new ArgumentException("TimeZoneId is invalid or has corrupted timezone data.", nameof(timeZoneId), ex); }
    }

    public static DateOnly LocalDate(DateTime utcNow, string? timeZoneId)
    {
        if (utcNow.Kind != DateTimeKind.Utc) throw new ArgumentException("The supplied instant must be UTC.", nameof(utcNow));
        return DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(utcNow, Resolve(timeZoneId)));
    }

    public static bool IsCurrentlyValid(string status, DateOnly startDate, DateOnly? endDate, DateOnly traineeLocalDate) =>
        string.Equals(status, "Active", StringComparison.Ordinal)
        && startDate <= traineeLocalDate
        && (!endDate.HasValue || endDate.Value >= traineeLocalDate);
}
