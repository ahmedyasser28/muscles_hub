namespace Muscles_Hub.Exceptions;

/// <summary>Thrown when an authenticated user does not have permission to perform an action.</summary>
public class ForbiddenException : Exception
{
    public ForbiddenException(string message) : base(message) { }
}

/// <summary>Thrown when a requested resource creation conflicts with existing state (e.g. duplicate profile).</summary>
public class ConflictException : Exception
{
    public ConflictException(string message) : base(message) { }
}

/// <summary>Thrown when a requested resource is not found.</summary>
public class NotFoundException : Exception
{
    public NotFoundException(string message) : base(message) { }
}

/// <summary>Thrown when an input parameter or state validation fails with a bad request.</summary>
public class BadRequestException : Exception
{
    public BadRequestException(string message) : base(message) { }
}
