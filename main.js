// ============ STATE MANAGEMENT ============
const API_URL = 'https://api.escuelajs.co/api/v1/products';
let allProducts = [];
let displayedProducts = [];
let currentPage = 1;
let itemsPerPage = 10;
let sortConfig = { column: null, order: 'asc' };

// ============ INIT ============
document.addEventListener('DOMContentLoaded', () => {
    loadAllProducts();
    attachAllListeners();
});

// ============ LOAD DATA ============
async function loadAllProducts() {
    try {
        const btn = document.getElementById('loadAllBtn');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<span class="loading"></span> Đang tải...';
        }

        const res = await fetch(`${API_URL}?offset=0&limit=50`);
        if (!res.ok) throw new Error('Lỗi tải dữ liệu');
        
        allProducts = await res.json();
        displayedProducts = [...allProducts];
        currentPage = 1;
        
        renderTable();
        updatePagination();
        updateNav();
        showAlert('✅ Tải 50 sản phẩm thành công!', 'success');
    } catch (e) {
        showAlert(`❌ ${e.message}`, 'danger');
    } finally {
        const btn = document.getElementById('loadAllBtn');
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="bi bi-arrow-clockwise"></i> Tải Tất Cả';
        }
    }
}

// ============ ATTACH LISTENERS ============
function attachAllListeners() {
    // Search
    const searchInput = document.getElementById('searchTitle');
    if (searchInput) searchInput.addEventListener('input', handleSearch);

    // Sort
    const titleBtn = document.getElementById('sortTitle');
    const priceBtn = document.getElementById('sortPrice');
    if (titleBtn) titleBtn.addEventListener('click', () => handleSort('title'));
    if (priceBtn) priceBtn.addEventListener('click', () => handleSort('price'));

    // Items per page
    const itemsSelect = document.getElementById('itemsPerPage');
    if (itemsSelect) itemsSelect.addEventListener('change', (e) => {
        itemsPerPage = parseInt(e.target.value);
        currentPage = 1;
        renderTable();
        updatePagination();
    });

    // Pagination buttons
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    if (prevBtn) prevBtn.addEventListener('click', prevPage);
    if (nextBtn) nextBtn.addEventListener('click', nextPage);

    // Export
    const exportBtn = document.getElementById('exportCsvBtn');
    if (exportBtn) exportBtn.addEventListener('click', exportCSV);

    // Add product
    const addBtn = document.getElementById('addProductBtn');
    if (addBtn) addBtn.addEventListener('click', () => {
        resetForm();
        document.getElementById('productId').value = '';
        document.getElementById('modalTitle').innerHTML = '<i class="bi bi-plus-circle"></i> Thêm Sản Phẩm Mới';
    });

    // Save
    const saveBtn = document.getElementById('saveProductBtn');
    if (saveBtn) saveBtn.addEventListener('click', saveProduct);

    // Edit from detail
    const editBtn = document.getElementById('editFromDetailBtn');
    if (editBtn) editBtn.addEventListener('click', editFromDetail);

    // Image preview
    const imgInput = document.getElementById('productImage');
    if (imgInput) imgInput.addEventListener('input', showPreview);

    // Reset form when product modal closes
    const productModal = document.getElementById('productModal');
    if (productModal) {
        productModal.addEventListener('hidden.bs.modal', () => {
            resetForm();
            document.getElementById('modalTitle').innerHTML = '<i class="bi bi-plus-circle"></i> Quản Lý Sản Phẩm';
        });
    }
}

// ============ SEARCH ============
function handleSearch() {
    const term = document.getElementById('searchTitle').value.trim().toLowerCase();
    
    if (!term) {
        displayedProducts = [...allProducts];
        showAlert('✅ Đã reset bộ lọc', 'info');
    } else {
        displayedProducts = allProducts.filter(p => 
            p.title && p.title.toLowerCase().includes(term)
        );
        const count = displayedProducts.length;
        showAlert(count > 0 
            ? `✅ Tìm thấy ${count} sản phẩm` 
            : `⚠️ Không tìm thấy`, 
            count > 0 ? 'success' : 'warning');
    }
    
    currentPage = 1;
    renderTable();
    updatePagination();
}

// ============ SORT ============
function handleSort(col) {
    // Toggle or set
    if (sortConfig.column === col) {
        sortConfig.order = sortConfig.order === 'asc' ? 'desc' : 'asc';
    } else {
        sortConfig.column = col;
        sortConfig.order = 'asc';
    }

    // Sort
    displayedProducts.sort((a, b) => {
        let vA, vB;
        
        if (col === 'title') {
            vA = (a.title || '').toLowerCase();
            vB = (b.title || '').toLowerCase();
            return sortConfig.order === 'asc' 
                ? vA.localeCompare(vB)
                : vB.localeCompare(vA);
        } else {
            vA = parseFloat(a.price || 0);
            vB = parseFloat(b.price || 0);
            return sortConfig.order === 'asc' ? vA - vB : vB - vA;
        }
    });

    currentPage = 1;
    renderTable();
    updatePagination();
    updateSortUI();
    
    const dir = sortConfig.order === 'asc' ? 'tăng dần' : 'giảm dần';
    const cName = col === 'title' ? 'tiêu đề' : 'giá';
    showAlert(`✅ Sắp xếp ${cName} ${dir}`, 'success');
}

function updateSortUI() {
    const titleBtn = document.getElementById('sortTitle');
    const priceBtn = document.getElementById('sortPrice');
    if (!titleBtn || !priceBtn) return;

    // Reset
    titleBtn.classList.remove('active');
    priceBtn.classList.remove('active');
    let tIcon = titleBtn.querySelector('.sort-icon');
    let pIcon = priceBtn.querySelector('.sort-icon');
    if (tIcon) tIcon.className = 'bi bi-arrow-down-up sort-icon';
    if (pIcon) pIcon.className = 'bi bi-arrow-down-up sort-icon';

    // Update active
    if (sortConfig.column === 'title') {
        titleBtn.classList.add('active');
        if (tIcon) tIcon.className = sortConfig.order === 'asc' 
            ? 'bi bi-sort-alpha-down sort-icon'
            : 'bi bi-sort-alpha-up sort-icon';
    } else if (sortConfig.column === 'price') {
        priceBtn.classList.add('active');
        if (pIcon) pIcon.className = sortConfig.order === 'asc'
            ? 'bi bi-sort-numeric-down sort-icon'
            : 'bi bi-sort-numeric-up sort-icon';
    }
}

// ============ TABLE ============
function renderTable() {
    const tbody = document.getElementById('productsBody');
    if (!tbody) return;

    if (displayedProducts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><i class="bi bi-inbox"></i><p>Không có sản phẩm</p></div></td></tr>';
        return;
    }

    const start = (currentPage - 1) * itemsPerPage;
    const end = Math.min(start + itemsPerPage, displayedProducts.length);
    const page = displayedProducts.slice(start, end);

    tbody.innerHTML = page.map(p => `
        <tr data-bs-toggle="tooltip" title="<strong>Mô tả:</strong><br>${escapeHtml(p.description || 'Không có mô tả')}">
            <td><span class="product-id">#${p.id}</span></td>
            <td><span class="product-title">${p.title || 'N/A'}</span></td>
            <td><span class="product-price">$${(p.price || 0).toFixed(2)}</span></td>
            <td><span class="product-category">${p.category?.name || 'N/A'}</span></td>
            <td><img src="${p.images?.[0] || 'https://via.placeholder.com/80x70'}" alt="${p.title}" class="product-image" onerror="this.src='https://via.placeholder.com/80x70'"></td>
            <td>
                <div class="table-actions">
                    <button class="btn btn-sm btn-info" onclick="viewDetail(${p.id})"><i class="bi bi-eye"></i></button>
                    <button class="btn btn-sm btn-warning" onclick="editProduct(${p.id})"><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-sm btn-danger" onclick="deleteProduct(${p.id})"><i class="bi bi-trash"></i></button>
                </div>
            </td>
        </tr>
    `).join('');

    // Init tooltips
    setTimeout(() => {
        document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(el => {
            const existing = bootstrap.Tooltip.getInstance(el);
            if (existing) existing.dispose();
            new bootstrap.Tooltip(el, { html: true });
        });
    }, 0);
}

function escapeHtml(text) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return (text || '').replace(/[&<>"']/g, m => map[m]);
}

// ============ PAGINATION ============
function updatePagination() {
    const total = displayedProducts.length;
    const pages = Math.ceil(total / itemsPerPage) || 1;
    const start = total === 0 ? 0 : ((currentPage - 1) * itemsPerPage) + 1;
    const end = Math.min(currentPage * itemsPerPage, total);
    const prog = total > 0 ? Math.round((end / total) * 100) : 0;

    const pageInfo = document.getElementById('pageInfo');
    if (pageInfo) pageInfo.textContent = `Trang ${currentPage} / ${pages}`;
    
    const dispCount = document.getElementById('displayedCount');
    if (dispCount) dispCount.textContent = total === 0 ? '0' : `${start}-${end}`;
    
    const totalCount = document.getElementById('totalCount');
    if (totalCount) totalCount.textContent = total;
    
    const progEl = document.getElementById('progressPercent');
    if (progEl) progEl.textContent = `${prog}%`;

    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    if (prevBtn) prevBtn.disabled = currentPage === 1;
    if (nextBtn) nextBtn.disabled = currentPage >= pages;
}

function prevPage() {
    if (currentPage > 1) {
        currentPage--;
        renderTable();
        updatePagination();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showAlert(`✅ Trang ${currentPage}`, 'info');
    }
}

function nextPage() {
    const pages = Math.ceil(displayedProducts.length / itemsPerPage);
    if (currentPage < pages) {
        currentPage++;
        renderTable();
        updatePagination();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showAlert(`✅ Trang ${currentPage}`, 'info');
    }
}

// ============ EXPORT CSV ============
function exportCSV() {
    if (displayedProducts.length === 0) {
        showAlert('⚠️ Không có dữ liệu', 'warning');
        return;
    }

    const start = (currentPage - 1) * itemsPerPage;
    const end = Math.min(start + itemsPerPage, displayedProducts.length);
    const data = displayedProducts.slice(start, end);

    const headers = ['ID', 'Tiêu Đề', 'Giá', 'Danh Mục', 'Mô Tả', 'Hình Ảnh'];
    const rows = [headers.join(',')];

    data.forEach(p => {
        rows.push([
            p.id,
            `"${(p.title || '').replace(/"/g, '""')}"`,
            p.price || 0,
            `"${(p.category?.name || '').replace(/"/g, '""')}"`,
            `"${(p.description || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`,
            `"${(p.images?.[0] || '').replace(/"/g, '""')}"`
        ].join(','));
    });

    const csv = '\uFEFF' + rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const ts = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    
    link.href = url;
    link.download = `products_p${currentPage}_${ts}.csv`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showAlert(`✅ Xuất ${data.length} sản phẩm`, 'success');
}

// ============ DETAIL MODAL ============
async function viewDetail(id) {
    try {
        const res = await fetch(`${API_URL}/${id}`);
        if (!res.ok) throw new Error('Lấy chi tiết thất bại');
        const p = await res.json();

        document.getElementById('detailId').textContent = p.id || '-';
        document.getElementById('detailId').dataset.productId = id;
        document.getElementById('detailTitle').textContent = p.title || '-';
        document.getElementById('detailPrice').textContent = p.price ? `$${p.price}` : '-';
        document.getElementById('detailCategory').textContent = p.category?.name || '-';
        document.getElementById('detailDescription').textContent = p.description || 'Không có';

        const img = document.getElementById('detailImage');
        img.src = p.images?.[0] || 'https://via.placeholder.com/400x400';
        img.alt = p.title || 'Product';

        const modal = new bootstrap.Modal(document.getElementById('detailModal'));
        modal.show();
    } catch (e) {
        showAlert(`❌ ${e.message}`, 'danger');
    }
}

function editFromDetail() {
    const id = document.getElementById('detailId').dataset.productId;
    if (id) {
        const modal = bootstrap.Modal.getInstance(document.getElementById('detailModal'));
        if (modal) modal.hide();
        setTimeout(() => editProduct(parseInt(id)), 300);
    }
}

// ============ EDIT MODAL ============
async function editProduct(id) {
    try {
        const res = await fetch(`${API_URL}/${id}`);
        if (!res.ok) throw new Error('Lấy thất bại');
        const p = await res.json();

        document.getElementById('productId').value = p.id;
        document.getElementById('productTitle').value = p.title || '';
        document.getElementById('productPrice').value = p.price || '';
        document.getElementById('productCategoryId').value = p.category?.id || '';
        document.getElementById('productDescription').value = p.description || '';
        document.getElementById('productImage').value = p.images?.[0] || '';
        
        document.getElementById('modalTitle').innerHTML = '<i class="bi bi-pencil"></i> Chỉnh Sửa';

        if (p.images?.[0]) {
            document.getElementById('previewImg').src = p.images[0];
            document.getElementById('imagePreview').style.display = 'block';
        }

        const modal = new bootstrap.Modal(document.getElementById('productModal'));
        modal.show();
    } catch (e) {
        showAlert(`❌ ${e.message}`, 'danger');
    }
}

function resetForm() {
    document.getElementById('productId').value = '';
    document.getElementById('productTitle').value = '';
    document.getElementById('productPrice').value = '';
    document.getElementById('productCategoryId').value = '';
    document.getElementById('productDescription').value = '';
    document.getElementById('productImage').value = '';
    document.getElementById('imagePreview').style.display = 'none';
    const noPreview = document.getElementById('noPreview');
    if (noPreview) noPreview.style.display = 'block';
}

function showPreview() {
    const url = document.getElementById('productImage').value.trim();
    const preview = document.getElementById('imagePreview');
    const noPreview = document.getElementById('noPreview');
    const img = document.getElementById('previewImg');
    
    if (url) {
        img.src = url;
        preview.style.display = 'block';
        if (noPreview) noPreview.style.display = 'none';
    } else {
        preview.style.display = 'none';
        if (noPreview) noPreview.style.display = 'block';
    }
}

// ============ SAVE PRODUCT ============
async function saveProduct() {
    const id = document.getElementById('productId').value;
    const title = document.getElementById('productTitle').value.trim();
    const price = parseFloat(document.getElementById('productPrice').value);
    const catId = parseInt(document.getElementById('productCategoryId').value);
    const desc = document.getElementById('productDescription').value.trim();
    const img = document.getElementById('productImage').value.trim();

    if (!title) {
        showAlert('❌ Nhập tiêu đề', 'warning');
        return;
    }
    if (!price || price <= 0) {
        showAlert('❌ Nhập giá hợp lệ', 'warning');
        return;
    }
    if (!catId || catId <= 0) {
        showAlert('❌ Nhập ID danh mục', 'warning');
        return;
    }

    const saveBtn = document.getElementById('saveProductBtn');
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<span class="loading"></span> Lưu...';

    try {
        const data = {
            title,
            price,
            description: desc || 'No description',
            categoryId: catId,
            images: [img || 'https://via.placeholder.com/300x300']
        };

        let res;
        if (id) {
            res = await fetch(`${API_URL}/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        } else {
            res = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        }

        if (!res.ok) throw new Error(`Lỗi: ${res.status}`);

        showAlert(`✅ ${id ? 'Cập nhật' : 'Tạo'} thành công!`, 'success');
        
        const modal = bootstrap.Modal.getInstance(document.getElementById('productModal'));
        if (modal) modal.hide();
        
        resetForm();
    } catch (e) {
        showAlert(`❌ ${e.message}`, 'danger');
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = '<i class="bi bi-check-circle"></i> Lưu';
    }
}

// ============ DELETE ============
async function deleteProduct(id) {
    if (!confirm(`Xóa sản phẩm ID ${id}?`)) return;

    try {
        const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Xóa thất bại');

        showAlert(`✅ Xóa thành công!`, 'success');
        
        allProducts = allProducts.filter(p => p.id !== id);
        displayedProducts = displayedProducts.filter(p => p.id !== id);

        renderTable();
        updatePagination();
        updateNav();
    } catch (e) {
        showAlert(`❌ ${e.message}`, 'danger');
    }
}

// ============ UTILITIES ============
function updateNav() {
    const el = document.getElementById('navTotal');
    if (el) el.textContent = allProducts.length || '0';
}

function showAlert(msg, type = 'info') {
    const container = document.getElementById('alertMessage');
    if (!container) return;

    const html = `
        <div class="alert alert-${type} alert-dismissible fade show">
            ${msg}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;

    container.innerHTML = html;

    setTimeout(() => {
        const alert = container.querySelector('.alert');
        if (alert) new bootstrap.Alert(alert).close();
    }, 5000);
}

