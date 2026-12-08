using System.Text.Json.Serialization;

namespace Muscles_Hub.Models.Enums;

/// <summary>
/// Status of an official Coach-Trainee professional relationship.
/// Stored as string in database: "Active", "Terminated", "Transferred".
/// </summary>
[JsonConverter(typeof(JsonStringEnumConverter))]
public enum RelationshipStatus
{
    Active,
    Terminated,
    Transferred
}
