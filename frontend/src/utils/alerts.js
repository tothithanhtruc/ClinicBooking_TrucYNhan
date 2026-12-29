import Swal from 'sweetalert2';

export function showSuccessAlert(title, text = '') {
  return Swal.fire({
    icon: 'success',
    title,
    text,
    confirmButtonColor: '#0d6efd',
    confirmButtonText: 'Đóng',
  });
}

export function showErrorAlert(title, text = 'Đã xảy ra lỗi. Vui lòng thử lại.') {
  return Swal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonColor: '#0d6efd',
    confirmButtonText: 'Đóng',
  });
}

export async function showConfirmAlert({
  title = 'Xác nhận thao tác',
  text = 'Bạn có chắc chắn muốn tiếp tục?',
  confirmButtonText = 'Xác nhận',
  cancelButtonText = 'Hủy',
  icon = 'warning',
} = {}) {
  const result = await Swal.fire({
    icon,
    title,
    text,
    showCancelButton: true,
    confirmButtonColor: '#0d6efd',
    cancelButtonColor: '#64748b',
    confirmButtonText,
    cancelButtonText,
    reverseButtons: true,
  });
  return result.isConfirmed;
}
