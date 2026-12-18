import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useExportData } from '../api/export';
import { getInitialState, renderComponentWithProviders } from '../testUtils';
import ExportDialogue from './exportDialogue.component';

vi.mock('../api/export', () => ({
  useExportData: vi.fn(),
}));

describe('ExportDialogue', () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    vi.mocked(useExportData, { partial: true }).mockReturnValue({
      mutateAsync: vi.fn(),
    });

    user = userEvent.setup();
  });

  it('renders ExportDialogue component', () => {
    renderComponentWithProviders(
      <ExportDialogue open={true} onClose={() => {}} />
    );
    const exportDataTitle = screen.getByText('Export Data');
    expect(exportDataTitle).toBeInTheDocument();
  });

  it('handles row change', async () => {
    renderComponentWithProviders(
      <ExportDialogue open={true} onClose={() => {}} />
    );
    const allRowsRadio = screen.getByLabelText('All Rows') as HTMLInputElement;
    await user.click(allRowsRadio);
    expect(allRowsRadio.checked).toBe(true);

    const visibleRowsRadio = screen.getByLabelText(
      'Visible Rows'
    ) as HTMLInputElement;
    await user.click(visibleRowsRadio);
    expect(visibleRowsRadio.checked).toBe(true);
    expect(allRowsRadio.checked).toBe(false);
  });

  it('handles export as HDF change', async () => {
    renderComponentWithProviders(
      <ExportDialogue open={true} onClose={() => {}} />
    );
    const checkbox = screen.getByRole('checkbox', {
      name: 'Export as HDF',
    }) as HTMLInputElement;

    expect(checkbox.checked).toBe(false);

    await user.click(checkbox);

    expect(checkbox.checked).toBe(true);
  });

  it('handles content change', async () => {
    renderComponentWithProviders(
      <ExportDialogue open={true} onClose={() => {}} />
    );
    const imagesCheckbox = screen.getByLabelText('Images') as HTMLInputElement;
    expect(imagesCheckbox.checked).toBe(false);

    await user.click(imagesCheckbox);
    expect(imagesCheckbox.checked).toBe(true);
  });

  it('handles closing the dialogue', async () => {
    const onCloseMock = vi.fn();
    renderComponentWithProviders(
      <ExportDialogue open={true} onClose={onCloseMock} />
    );
    const cancelButton = screen.getByText('Cancel');
    await user.click(cancelButton);
    expect(onCloseMock).toHaveBeenCalled();
  });

  it('handles export click', async () => {
    const onCloseMock = vi.fn();
    const exportData = vi.fn().mockResolvedValue({});
    vi.mocked(useExportData, { partial: true }).mockReturnValue({
      mutateAsync: exportData,
      isPending: true,
    });
    renderComponentWithProviders(
      <ExportDialogue open={true} onClose={onCloseMock} />
    );

    const exportButton = screen.getByText('Export');
    await user.click(exportButton);
    expect(exportData).toHaveBeenCalledWith({
      exportType: 'All Rows',
      dataToExport: {
        Scalars: true,
        Strings: true,
        Images: false,
        'Image Series': false,
        'Float Images': false,
        'Waveform CSVs': false,
        'Waveform Images': false,
        'Vector CSVs': false,
        'Vector Images': false,
      },
      exportAsHDF: false,
    });

    expect(screen.getByText('Generating export data...')).toBeVisible();
  });

  it('handles custom export types config', async () => {
    const onCloseMock = vi.fn();
    const exportData = vi.fn().mockResolvedValue({});
    vi.mocked(useExportData, { partial: true }).mockReturnValue({
      mutateAsync: exportData,
      isPending: true,
    });
    renderComponentWithProviders(
      <ExportDialogue open={true} onClose={onCloseMock} />,
      {
        preloadedState: {
          config: { ...getInitialState().config, exportTypes: [] },
        },
      }
    );

    const exportButton = screen.getByText('Export');
    await user.click(exportButton);
    expect(exportData).toHaveBeenCalledWith({
      exportType: 'All Rows',
      dataToExport: {},
      exportAsHDF: false,
    });

    expect(screen.getByText('Generating export data...')).toBeVisible();
  });
});
