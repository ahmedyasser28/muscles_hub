using Muscles_Hub.Models;

namespace Muscles_Hub.Services;

public sealed record CompletedWorkoutSession(int Id, int PlanDayId, DateTime CompletedAtUtc);

public sealed record PlanAdherenceMetrics(
    decimal ExpectedSessions,
    int CompletedSessionsCount,
    decimal SessionsCreditedTowardAdherence,
    int ExtraSessionsCount,
    decimal AdherencePercentage);

public static class PlanAdherenceCalculator
{
    public static PlanAdherenceMetrics Calculate(
        DateOnly startDate,
        DateOnly endDate,
        IReadOnlyCollection<PlanDay> planDays,
        IEnumerable<CompletedWorkoutSession> completedSessions)
    {
        if (endDate < startDate)
        {
            throw new ArgumentException("The plan end date cannot be earlier than its start date.");
        }

        if (planDays.Any(day => day.SessionsPerWeek <= 0))
        {
            throw new ArgumentException("Every workout day must have a positive sessions-per-week frequency.");
        }

        var endExclusiveDayNumber = endDate.DayNumber + 1;
        var validDayIds = planDays.Select(day => day.Id).ToHashSet();
        var validSessions = completedSessions
            .Where(session => validDayIds.Contains(session.PlanDayId))
            .Where(session =>
            {
                var date = DateOnly.FromDateTime(session.CompletedAtUtc);
                return date >= startDate && date <= endDate;
            })
            .DistinctBy(session => session.Id)
            .ToList();

        var completedByDayAndPeriod = new Dictionary<(int PlanDayId, int PeriodIndex), int>();
        foreach (var session in validSessions)
        {
            var completedDate = DateOnly.FromDateTime(session.CompletedAtUtc);
            var periodIndex = (completedDate.DayNumber - startDate.DayNumber) / 7;
            var key = (session.PlanDayId, periodIndex);
            completedByDayAndPeriod[key] = completedByDayAndPeriod.GetValueOrDefault(key) + 1;
        }

        var expectedSessions = 0m;
        var creditedSessions = 0m;
        var extraSessions = 0;
        var periodCount = (endExclusiveDayNumber - startDate.DayNumber + 6) / 7;

        foreach (var day in planDays)
        {
            for (var periodIndex = 0; periodIndex < periodCount; periodIndex++)
            {
                var periodStartDayNumber = startDate.DayNumber + periodIndex * 7;
                var periodEndDayNumber = Math.Min(periodStartDayNumber + 7, endExclusiveDayNumber);
                var activeDays = periodEndDayNumber - periodStartDayNumber;
                var expectedForDayAndPeriod = (decimal)day.SessionsPerWeek * activeDays / 7m;
                var completedForDayAndPeriod = completedByDayAndPeriod.GetValueOrDefault((day.Id, periodIndex));

                expectedSessions += expectedForDayAndPeriod;
                creditedSessions += Math.Min(completedForDayAndPeriod, expectedForDayAndPeriod);
                extraSessions += Math.Max(0, completedForDayAndPeriod - (int)Math.Ceiling(expectedForDayAndPeriod));
            }
        }

        var adherence = expectedSessions > 0
            ? Math.Round(Math.Min(creditedSessions / expectedSessions * 100m, 100m), 2, MidpointRounding.AwayFromZero)
            : 0m;

        return new PlanAdherenceMetrics(
            Math.Round(expectedSessions, 2, MidpointRounding.AwayFromZero),
            validSessions.Count,
            Math.Round(creditedSessions, 2, MidpointRounding.AwayFromZero),
            extraSessions,
            adherence);
    }
}
