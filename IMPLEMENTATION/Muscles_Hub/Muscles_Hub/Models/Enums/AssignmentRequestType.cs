using System.Text.Json.Serialization;

namespace Muscles_Hub.Models.Enums;

/// <summary>
/// Type of assignment request.
/// Stored as string in database: "InitialAssignment", "CoachChange".
/// </summary>
[JsonConverter(typeof(JsonStringEnumConverter))]
public enum AssignmentRequestType
{
    InitialAssignment,
    CoachChange
}
