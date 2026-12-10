using Api.Data;
using Api.Dtos;
using Api.Models;
using Api.Pagination;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace Api.Services;

public class ItemService(
    AppDbContext db,
    IValidator<CreateItemRequest> createValidator,
    ItemTypeService itemTypeService,
    StatusService statusService,
    ProjectService projectService
)
{
    public async Task<IReadOnlyList<ItemDto>> GetItemsFromProjectAsync(
        int projectId,
        int currentUserId,
        bool currentUserIsAdmin,
        CancellationToken ct = default
    )
    {
        await EnsureProjectAccessAsync(projectId, currentUserId, currentUserIsAdmin, ct);

        return await db
            .Items.AsNoTracking()
            .Where(i => i.Projectid == projectId)
            .OrderByDescending(i => i.Itemid)
            .Select(i => new ItemDto(
                i.Itemid,
                i.Projectid,
                i.Title,
                i.Description,
                i.Itemtypeid,
                i.Statusid,
                i.Itemtype.Name,
                i.Status.Name
            ))
            .ToListAsync(ct);
    }

    public async Task<Page<ItemDto>> GetItemsPageAsync(
        int projectId,
        int currentUserId,
        bool currentUserIsAdmin,
        int pageNumber = 1,
        int pageSize = 20,
        CancellationToken ct = default
    )
    {
        await EnsureProjectAccessAsync(projectId, currentUserId, currentUserIsAdmin, ct);

        var query = db
            .Items.AsNoTracking()
            .Include(i => i.Itemtype)
            .Include(i => i.Status)
            .Where(i => i.Projectid == projectId)
            .OrderByDescending(i => i.Itemid);

        var page = await Page<Item>.FromQueryAsync(query, pageNumber, pageSize, ct);

        return page.Map(ItemDto.FromEntity); // Page<Item> -> Page<ItemDto>
    }

    public async Task<ItemDto> GetByIdAsync(
        int itemId,
        int currentUserId,
        bool currentUserIsAdmin,
        CancellationToken ct = default
    )
    {
        var item =
            await db
                .Items.AsNoTracking()
                .Include(i => i.Itemtype)
                .Include(i => i.Status)
                .Include(i => i.Project)
                .FirstOrDefaultAsync(i => i.Itemid == itemId, ct)
            ?? throw new KeyNotFoundException($"Item '{itemId}' was not found.");

        // same response as a missing item so we don't leak which ids exist
        if (
            !await projectService.CanAccessAsync(
                item.Projectid,
                currentUserId,
                currentUserIsAdmin,
                ct
            )
        )
        {
            throw new KeyNotFoundException($"Item '{itemId}' was not found.");
        }

        return ItemDto.FromEntity(item);
    }

    public async Task<ItemDto> CreateAsync(
        CreateItemRequest request,
        int currentUserId,
        bool currentUserIsAdmin,
        CancellationToken ct = default
    )
    {
        await createValidator.ValidateAndThrowAsync(request, ct);

        await EnsureProjectAccessAsync(request.ProjectId, currentUserId, currentUserIsAdmin, ct);

        await itemTypeService.EnsureAssignableAsync(request.ItemTypeId, null, ct);
        await statusService.EnsureAssignableAsync(request.StatusId, null, ct);

        var item = new Item
        {
            Title = request.Title.Trim(),
            Description = request.Description?.Trim(),
            Projectid = request.ProjectId,
            Itemtypeid = request.ItemTypeId,
            Statusid = request.StatusId,
        };

        db.Items.Add(item);
        await db.SaveChangesAsync(ct);

        return ItemDto.FromEntity(item);
    }

    public async Task<ItemDto> UpdateAsync(
        int itemId,
        CreateItemRequest request,
        int currentUserId,
        bool currentUserIsAdmin,
        CancellationToken ct = default
    )
    {
        await createValidator.ValidateAndThrowAsync(request, ct);

        var item =
            await db.Items.FirstOrDefaultAsync(i => i.Itemid == itemId, ct)
            ?? throw new KeyNotFoundException($"Item '{itemId}' was not found.");

        // same response as a missing item so we don't leak which ids exist
        if (
            !await projectService.CanAccessAsync(
                item.Projectid,
                currentUserId,
                currentUserIsAdmin,
                ct
            )
        )
        {
            throw new KeyNotFoundException($"Item '{itemId}' was not found.");
        }

        // the project is set when the item is created; editing doesn't move it
        if (request.ProjectId != item.Projectid)
        {
            throw new ValidationException("An item cannot be moved to another project.");
        }

        // unchanged type/status pass even if they were deactivated since
        await itemTypeService.EnsureAssignableAsync(request.ItemTypeId, item.Itemtypeid, ct);
        await statusService.EnsureAssignableAsync(request.StatusId, item.Statusid, ct);

        item.Title = request.Title.Trim();
        item.Description = request.Description.Trim();
        item.Itemtypeid = request.ItemTypeId;
        item.Statusid = request.StatusId;

        await db.SaveChangesAsync(ct);

        // reload names for the DTO
        await db.Entry(item).Reference(i => i.Project).LoadAsync(ct);
        await db.Entry(item).Reference(i => i.Itemtype).LoadAsync(ct);
        await db.Entry(item).Reference(i => i.Status).LoadAsync(ct);

        return ItemDto.FromEntity(item);
    }

    private async Task EnsureProjectAccessAsync(
        int projectId,
        int currentUserId,
        bool currentUserIsAdmin,
        CancellationToken ct
    )
    {
        var projectExists = await db.Projects.AnyAsync(p => p.Projectid == projectId, ct);

        if (
            !projectExists
            || !await projectService.CanAccessAsync(
                projectId,
                currentUserId,
                currentUserIsAdmin,
                ct
            )
        )
        {
            throw new KeyNotFoundException($"Project '{projectId}' was not found.");
        }
    }
}
