using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.Models;

public class CoachTraineeRelationship
{
    /// <summary>Primary Key</summary>
    public int Id { get; set; }

    /// <summary>Foreign Key to ApplicationUser (Coach)</summary>
    public int CoachId { get; set; }
    public ApplicationUser Coach { get; set; } = null!;

    /// <summary>Foreign Key to ApplicationUser (Trainee)</summary>
    public int TraineeId { get; set; }
    public ApplicationUser Trainee { get; set; } = null!;

    /// <summary>
    /// Current status of the relationship: Active, Terminated, or Transferred.
    /// Stored as nvarchar(50).
    /// </summary>
    public RelationshipStatus Status { get; set; } = RelationshipStatus.Active;

    /// <summary>UTC timestamp when the relationship became active</summary>
    public DateTime StartedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>UTC timestamp when relationship ended; NULL while Active</summary>
    public DateTime? EndedAtUtc { get; set; }

    /// <summary>Administrative or transfer reason note; NULL while Active</summary>
    public string? TerminationReason { get; set; }

    /// <summary>Record creation timestamp in UTC</summary>
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>Record last modification timestamp in UTC</summary>
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>Navigation property for complaints associated with this relationship</summary>
    public ICollection<TraineeComplaint> Complaints { get; set; } = new List<TraineeComplaint>();
}
