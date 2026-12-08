using System.Text.Json.Serialization;

namespace Muscles_Hub.Models.Enums;

/// <summary>
/// Audit action type recorded in complaint history.
/// Stored as string in database: "Submission", "StatusUpdate", "ResolutionAdded", "Reopened".
/// </summary>
[JsonConverter(typeof(JsonStringEnumConverter))]
public enum ComplaintActionType
{
    Submission,
    StatusUpdate,
    ResolutionAdded,
    Reopened
}
