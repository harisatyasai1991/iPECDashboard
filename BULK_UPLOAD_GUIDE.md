# Bulk Substation Upload Guide

## Overview
The bulk upload feature allows you to add multiple substations at once using an Excel file, saving significant time when managing large numbers of substations.

## Step-by-Step Instructions

### Step 1: Download the Template
1. Log in to the admin dashboard with your credentials
2. Navigate to **Substation Management**
3. Click the green **"Download Template"** button
4. Save the `substations_template.xlsx` file to your computer

### Step 2: Fill the Template

The template has the following structure:

| Column | Description | Required | Valid Values |
|--------|-------------|----------|--------------|
| **Substation Name** | Unique name for the substation | Yes | Any text (e.g., "Al Nabaj", "New Zallum") |
| **Phase Name** | Name of the phase this substation belongs to | Yes | Must match an existing phase exactly (e.g., "Phase-1", "Phase-2") |
| **Region** | Geographic region | Yes | One of: Central, Eastern, Southern, Western |
| **Category** | Optional classification | No | Any text (e.g., "High Voltage", "Medium Voltage") |

**Example Data:**
```
Al Nabaj          | Phase-1 | Central  | High Voltage
New Zallum        | Phase-1 | Eastern  | Medium Voltage
N.Sakaka Ind'l    | Phase-1 | Western  | 
```

### Step 3: Important Guidelines

✅ **DO:**
- Make sure phase names match existing phases exactly (case-sensitive)
- Use only the valid regions: Central, Eastern, Southern, Western
- Keep substation names unique
- Leave category empty if not needed
- Start filling data from Row 5 onwards (after the example rows)

❌ **DON'T:**
- Don't change the column headers
- Don't use phases that don't exist yet (create them first)
- Don't leave required fields (Name, Phase, Region) empty
- Don't use invalid regions

### Step 4: Upload the File
1. Go back to **Substation Management** page
2. Click the orange **"Upload Excel"** button
3. Select your filled template file
4. Wait for the upload to complete

### Step 5: Review Results

After upload, you'll see:
- ✅ **Success message**: "Successfully imported X substations"
- ⚠️ **Warning** (if any): Shows number of rows with errors
- 📋 **Table update**: New substations appear immediately in the table

**Error Handling:**
- If some rows have errors, valid rows will still be imported
- Check browser console for detailed error messages
- Common errors:
  - Phase not found → Create the phase first
  - Invalid region → Use only: Central, Eastern, Southern, Western
  - Duplicate name → Substation name already exists
  - Missing required field → Fill in Name, Phase, and Region

## Template Format Details

### File Structure
```
Row 1: Title (SUBSTATION BULK UPLOAD TEMPLATE)
Row 2: Instructions
Row 3: Empty
Row 4: Column Headers
Row 5+: Your data (replace examples with your data)
```

### Styled Headers
- The template has professionally styled headers with:
  - Blue background (#019CDC - iPEC blue)
  - White text
  - Bold font
  - Proper column widths

## Example Workflow

### Scenario: Adding 50 substations for Phase-1

1. **Prepare:**
   - Ensure "Phase-1" exists in Phase Management
   - Have your substation list ready

2. **Download & Fill:**
   ```
   Download template.xlsx
   → Fill 50 rows with substation data
   → Save the file
   ```

3. **Upload:**
   ```
   Click "Upload Excel"
   → Select filled file
   → Wait 2-3 seconds
   ```

4. **Verify:**
   ```
   Success: "Successfully imported 50 substations"
   → All 50 appear in the table
   → Ready to track progress
   ```

## Validation Rules

The system validates each row before importing:

| Check | Rule |
|-------|------|
| **Substation Name** | Must not be empty, must be unique |
| **Phase Name** | Must match an existing phase exactly |
| **Region** | Must be one of: Central, Eastern, Southern, Western |
| **Duplicate Detection** | Prevents importing substations that already exist |
| **Row Limit** | No limit - can import hundreds of substations |

## Tips for Large Imports

### For 100+ Substations:
1. Break into multiple files (e.g., 50 per file) for easier management
2. Import one region at a time to stay organized
3. Keep a backup copy of your filled template
4. Verify first batch before importing remaining data

### Performance:
- ✅ Bulk upload is much faster than manual entry
- ✅ Validates all data before insertion
- ✅ Transaction-based: all valid rows are imported together
- ✅ No page refresh needed - table updates automatically

## Troubleshooting

### "Phase 'Phase-X' not found"
**Solution:** Go to Phase Management and create the phase first, then re-upload.

### "Invalid region 'North'"
**Solution:** Use only valid regions: Central, Eastern, Southern, or Western.

### "Substation 'Name' already exists"
**Solution:** Either rename the substation in the Excel file or remove the existing one from the database.

### "Failed to upload file"
**Solution:** 
- Check file format (.xlsx or .xls)
- Ensure you're logged in
- Verify file is not corrupted
- Try re-downloading the template and filling it again

### Upload button says "Uploading..." and doesn't finish
**Solution:**
- Check your internet connection
- Verify backend server is running
- Look at browser console for error messages
- Try with a smaller batch first (10-20 rows)

## Advanced Features

### Partial Success Handling
If you upload 100 rows and 5 have errors:
- ✅ 95 valid substations will be imported
- ⚠️ You'll see: "Successfully imported 95 substations. 5 rows had errors."
- 📋 Error details appear in console
- 🔄 Fix the 5 errors and re-upload just those rows

### Error Prevention
The system prevents:
- Duplicate imports (checks names)
- Invalid phase references
- Empty required fields
- Wrong region names

## Sample Data

Here's a complete example you can copy:

```
Substation Name       | Phase Name | Region   | Category
Al Nabaj              | Phase-1    | Central  | High Voltage
New Zallum            | Phase-1    | Eastern  | Medium Voltage
N.Sakaka Industrial   | Phase-1    | Western  | 
Riyadh Central        | Phase-1    | Central  | Critical Infrastructure
Eastern Hub           | Phase-1    | Eastern  | Distribution
Southern Gateway      | Phase-1    | Southern | Transmission
Western Terminal      | Phase-1    | Western  | High Priority
```

## Benefits

✨ **Time Savings:**
- Manual entry: ~30 seconds per substation
- Bulk upload: 100 substations in ~5 seconds

✨ **Accuracy:**
- Pre-validation catches errors before import
- Template format ensures consistency
- No typos from repeated manual entry

✨ **Efficiency:**
- Import once instead of clicking 100+ times
- Easy to prepare data in Excel/spreadsheet tools
- Can copy from existing project documentation

## Integration with Other Features

After bulk upload:
1. **Progress Tracking**: Navigate to Data Entry to update progress for all substations
2. **Dashboard**: Public dashboard automatically shows new substations
3. **Excel Export**: Download complete data including bulk-imported substations
4. **Filtering**: Filter by region to manage substations in groups

---

**Questions or Issues?**
Check the console for detailed error messages or refer to the PROJECT_DOCUMENTATION.md file.
