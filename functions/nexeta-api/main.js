const { Client, TablesDB, Account, Query, ID } = require('node-appwrite');

/**
 * Appwrite Serverless Function Gateway for Nexeta Service OS
 * Multi-Tenant Security Boundary & API Gateway
 */
module.exports = async ({ req, res, log, error }) => {
  // Appwrite-injected System Variables
  const endpoint = process.env.APPWRITE_FUNCTION_API_ENDPOINT || 'https://fra.cloud.appwrite.io/v1';
  const projectId = process.env.APPWRITE_FUNCTION_PROJECT_ID || '6ac074ae000839e08f77';

  // Execution-time ephemeral API key injected by Appwrite Function runtime
  const apiKey = req.headers['x-appwrite-key'] || '';

  // Custom Configuration Variables (NEXETA_ prefix to avoid reserved APPWRITE_ prefix)
  const databaseId = process.env.NEXETA_DATABASE_ID || '6ac350f90033910df4de';
  const workspacesTableId = process.env.NEXETA_WORKSPACES_TABLE_ID || '6ac351d7002c2eb4e19d';
  const customersTableId = process.env.NEXETA_CUSTOMERS_TABLE_ID || '6ac35fb000391432f69a';
  const leadsTableId = process.env.NEXETA_LEADS_TABLE_ID || 'leads';
  const servicesTableId = process.env.NEXETA_SERVICES_TABLE_ID || 'services';
  const teamTableId = process.env.NEXETA_TEAM_TABLE_ID || 'team';
  const jobsTableId = process.env.NEXETA_JOBS_TABLE_ID || 'jobs';
  const quotesTableId = process.env.NEXETA_QUOTES_TABLE_ID || 'quotes';
  const invoicesTableId = process.env.NEXETA_INVOICES_TABLE_ID || 'invoices';
  const paymentsTableId = process.env.NEXETA_PAYMENTS_TABLE_ID || 'payments';

  // Allowed Enum Values
  const VALID_JOB_STATUSES = ['scheduled', 'in_progress', 'completed', 'cancelled'];
  const VALID_JOB_PRIORITIES = ['low', 'medium', 'high', 'urgent'];
  const VALID_QUOTE_STATUSES = ['draft', 'sent', 'approved', 'rejected', 'converted'];
  const VALID_INVOICE_STATUSES = ['draft', 'sent', 'paid', 'partial', 'overdue', 'void'];
  const VALID_PAYMENT_METHODS = ['cash', 'credit_card', 'debit_card', 'bank_transfer', 'check', 'other'];

  // Lead Schema Allowed Enum Values
  const VALID_LEAD_STATUSES = ['new', 'contacted', 'qualified', 'estimate_sent', 'won', 'lost'];
  const VALID_LEAD_PRIORITIES = ['low', 'medium', 'high', 'urgent'];
  const VALID_LEAD_SOURCES = ['phone', 'website', 'referral', 'google', 'walk-in'];

  // 1. Authenticated User Verification
  // Appwrite Gateway securely verifies session and injects the authoritative user ID
  const userId = req.headers['x-appwrite-user-id'] || '';

  if (!userId) {
    return res.json(
      { success: false, error: 'Unauthorized: Active user session required' },
      401
    );
  }

  // Initialize Appwrite Server SDK Client with Ephemeral Function API Key
  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId);

  if (apiKey) {
    client.setKey(apiKey);
  }

  const tablesDB = new TablesDB(client);

  // 2. Parse Request Payload
  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch (err) {
    return res.json({ success: false, error: 'Invalid JSON request body' }, 400);
  }

  const { action, payload = {} } = body;

  try {
    /**
     * Server-Side Workspace Verification Helper
     * Resolves the authenticated user's authoritative workspace row directly from the database.
     * NEVER trusts workspace_id or owner_id provided by the frontend.
     */
    const getVerifiedWorkspace = async () => {
      const response = await tablesDB.listRows({
        databaseId,
        tableId: workspacesTableId,
        queries: [Query.equal('owner_id', userId)],
      });
      const rows = response.rows || [];
      return rows.length > 0 ? rows[0] : null;
    };

    // Schema compatibility & inspection helpers
    const tableColumnsCache = {};
    const getTableColumns = async (tableId) => {
      if (tableColumnsCache[tableId]) return tableColumnsCache[tableId];
      try {
        const res = await tablesDB.listColumns({ databaseId, tableId });
        const cols = (res.columns || []).map((c) => c.key || c.id || c.name);
        if (cols && cols.length > 0) {
          tableColumnsCache[tableId] = new Set(cols);
          return tableColumnsCache[tableId];
        }
      } catch (e) {
        // Ignored if listColumns is restricted
      }
      try {
        const res = await tablesDB.listRows({
          databaseId,
          tableId,
          queries: [Query.limit(1)],
        });
        if (res.rows && res.rows.length > 0) {
          const sample = res.rows[0];
          const keys = Object.keys(sample).filter((k) => !k.startsWith('$'));
          if (keys.length > 0) {
            tableColumnsCache[tableId] = new Set(keys);
            return tableColumnsCache[tableId];
          }
        }
      } catch (e) {
        // Ignored
      }
      return null;
    };

    const safeCreateRow = async (tableId, data) => {
      let payloadData = { ...data };
      for (let attempt = 0; attempt < 10; attempt++) {
        try {
          return await tablesDB.createRow({
            databaseId,
            tableId,
            rowId: ID.unique(),
            data: payloadData,
          });
        } catch (err) {
          const msg = err.message || '';
          const match =
            msg.match(/Attribute ["']?([a-zA-Z0-9_]+)["']? not found/i) ||
            msg.match(/Unknown attribute:?\s*["']?([a-zA-Z0-9_]+)["']?/i) ||
            msg.match(/Attribute ["']?([a-zA-Z0-9_]+)["']? (?:is not allowed|does not exist)/i);
          if (match && match[1] && payloadData[match[1]] !== undefined) {
            const missingCol = match[1];
            delete payloadData[missingCol];
            if (tableColumnsCache[tableId]) {
              tableColumnsCache[tableId].delete(missingCol);
            }
            continue;
          }
          throw err;
        }
      }
    };

    const safeUpdateRow = async (tableId, rowId, data) => {
      let payloadData = { ...data };
      for (let attempt = 0; attempt < 10; attempt++) {
        try {
          return await tablesDB.updateRow({
            databaseId,
            tableId,
            rowId,
            data: payloadData,
          });
        } catch (err) {
          const msg = err.message || '';
          const match =
            msg.match(/Attribute ["']?([a-zA-Z0-9_]+)["']? not found/i) ||
            msg.match(/Unknown attribute:?\s*["']?([a-zA-Z0-9_]+)["']?/i) ||
            msg.match(/Attribute ["']?([a-zA-Z0-9_]+)["']? (?:is not allowed|does not exist)/i);
          if (match && match[1] && payloadData[match[1]] !== undefined) {
            const missingCol = match[1];
            delete payloadData[missingCol];
            if (tableColumnsCache[tableId]) {
              tableColumnsCache[tableId].delete(missingCol);
            }
            continue;
          }
          throw err;
        }
      }
    };

    const getAllWorkspacePayments = async (workspaceId) => {
      let allPayments = [];
      let offset = 0;
      const limit = 100;
      for (let page = 0; page < 10; page++) {
        try {
          const res = await tablesDB.listRows({
            databaseId,
            tableId: paymentsTableId,
            queries: [
              Query.equal('workspace_id', workspaceId),
              Query.limit(limit),
              Query.offset(offset),
            ],
          });
          const rows = res.rows || [];
          allPayments = allPayments.concat(rows);
          if (rows.length < limit) break;
          offset += limit;
        } catch (e) {
          if (page === 0) {
            try {
              const res = await tablesDB.listRows({
                databaseId,
                tableId: paymentsTableId,
                queries: [Query.equal('workspace_id', workspaceId)],
              });
              return res.rows || [];
            } catch (e2) {
              return allPayments;
            }
          }
          break;
        }
      }
      return allPayments;
    };

    const getInvoicePayments = async (workspaceId, invoiceId) => {
      if (!invoiceId) return [];

      try {
        const res = await tablesDB.listRows({
          databaseId,
          tableId: paymentsTableId,
          queries: [
            Query.equal('workspace_id', workspaceId),
            Query.equal('invoice_id', invoiceId),
            Query.limit(100),
          ],
        });
        if (res && Array.isArray(res.rows) && res.rows.length > 0) {
          return res.rows;
        }
      } catch (e) {
        // Query by invoice_id may fail if attribute is unindexed in Appwrite
      }

      const allWorkspacePayments = await getAllWorkspacePayments(workspaceId);
      return allWorkspacePayments.filter(
        (p) => (p.invoice_id === invoiceId || p.invoiceId === invoiceId)
      );
    };

    const normalizeInvoice = (inv, actualPaidOverride = null) => {
      if (!inv) return inv;
      const total = Number(inv.total) || 0;
      let paid = 0;
      if (actualPaidOverride !== null && !isNaN(actualPaidOverride)) {
        paid = Math.round(Number(actualPaidOverride) * 100) / 100;
      } else {
        const p1 = Number(inv.paid_amount);
        const p2 = Number(inv.amount_paid);
        paid = Math.max(isNaN(p1) ? 0 : p1, isNaN(p2) ? 0 : p2);
      }
      const balance = Math.max(0, Math.round((total - paid) * 100) / 100);
      let status = inv.status;
      if (status !== 'void') {
        if (balance <= 0 && total > 0) {
          status = 'paid';
        } else if (paid > 0 && balance > 0) {
          status = 'partial';
        }
      }
      return {
        ...inv,
        total,
        amount_paid: paid,
        paid_amount: paid,
        balance,
        status,
      };
    };

    const normalizePayment = async (p) => {
      if (!p) return p;
      const method = p.method || p.payment_method || 'other';
      let invoiceNumber = p.invoice_number;
      let customerName = p.customer_name;
      let customerId = p.customer_id;

      if ((!invoiceNumber || !customerName) && p.invoice_id) {
        try {
          const inv = await tablesDB.getRow({
            databaseId,
            tableId: invoicesTableId,
            rowId: p.invoice_id,
          });
          if (inv) {
            invoiceNumber = invoiceNumber || inv.invoice_number || `INV-${inv.$id.slice(-6)}`;
            customerName = customerName || inv.customer_name || 'Client';
            customerId = customerId || inv.customer_id;
          }
        } catch (e) {}
      }

      return {
        ...p,
        amount: Number(p.amount) || 0,
        method,
        payment_method: method,
        payment_number: p.payment_number || `PAY-${p.$id.slice(-6)}`,
        invoice_number: invoiceNumber || (p.invoice_id ? `INV-${p.invoice_id.slice(-6)}` : 'N/A'),
        customer_name: customerName || 'Client',
        customer_id: customerId || p.customer_id || '',
      };
    };

    // 3. Action Router
    switch (action) {
      // -------------------------------------------------------------
      // WORKSPACE OPERATIONS
      // -------------------------------------------------------------
      case 'getMyWorkspace': {
        const workspace = await getVerifiedWorkspace();
        return res.json({ success: true, data: workspace });
      }

      case 'createWorkspace': {
        const { name, business_type, country = '', phone = '', email = '' } = payload;
        if (!name || !business_type) {
          return res.json(
            { success: false, error: 'Missing required workspace fields (name, business_type)' },
            400
          );
        }

        // Check if user already owns a workspace
        const existing = await getVerifiedWorkspace();
        if (existing) {
          return res.json({ success: true, data: existing });
        }

        const workspaceData = {
          name: name.trim(),
          business_type,
          country: country.trim(),
          phone: phone.trim(),
          email: email.trim(),
          owner_id: userId,
          created_at: new Date().toISOString(),
        };

        const newWorkspace = await tablesDB.createRow({
          databaseId,
          tableId: workspacesTableId,
          rowId: ID.unique(),
          data: workspaceData,
        });

        return res.json({ success: true, data: newWorkspace });
      }

      case 'updateWorkspace': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const { name, business_type, country, phone, email } = payload;
        const updateData = {};
        if (name !== undefined && name.trim()) updateData.name = name.trim();
        if (business_type !== undefined) updateData.business_type = business_type;
        if (country !== undefined) updateData.country = country.trim();
        if (phone !== undefined) updateData.phone = phone.trim();
        if (email !== undefined) updateData.email = email.trim();

        const updated = await tablesDB.updateRow({
          databaseId,
          tableId: workspacesTableId,
          rowId: workspace.$id,
          data: updateData,
        });

        return res.json({ success: true, data: updated });
      }

      // -------------------------------------------------------------
      // CUSTOMER OPERATIONS
      // -------------------------------------------------------------
      case 'listCustomers': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { searchKeyword = '' } = payload;

        // CRITICAL MULTI-TENANT QUERY: Enforced strictly by verified workspace_id
        const response = await tablesDB.listRows({
          databaseId,
          tableId: customersTableId,
          queries: [Query.equal('workspace_id', verifiedWorkspaceId)],
        });

        let customers = response.rows || [];

        // Server-side keyword filtering if search term provided
        if (searchKeyword && searchKeyword.trim()) {
          const term = searchKeyword.toLowerCase().trim();
          customers = customers.filter(
            (c) =>
              (c.name && c.name.toLowerCase().includes(term)) ||
              (c.email && c.email.toLowerCase().includes(term)) ||
              (c.phone && c.phone.toLowerCase().includes(term)) ||
              (c.address && c.address.toLowerCase().includes(term))
          );
        }

        return res.json({ success: true, data: customers });
      }

      case 'createCustomer': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { name, phone = '', email = '', address = '', notes = '' } = payload;

        if (!name || !name.trim()) {
          return res.json({ success: false, error: 'Customer name is required' }, 400);
        }

        const customerData = {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          address: address.trim(),
          notes: notes.trim(),
          workspace_id: verifiedWorkspaceId,
          created_at: new Date().toISOString(),
        };

        const newCustomer = await tablesDB.createRow({
          databaseId,
          tableId: customersTableId,
          rowId: ID.unique(),
          data: customerData,
        });

        return res.json({ success: true, data: newCustomer });
      }

      case 'updateCustomer': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { customerId, name, phone, email, address, notes } = payload;

        if (!customerId) {
          return res.json({ success: false, error: 'Customer ID is required for update' }, 400);
        }

        // Security verification: Verify customer row belongs to the verified workspace
        const existingCustomer = await tablesDB.getRow({
          databaseId,
          tableId: customersTableId,
          rowId: customerId,
        });

        if (!existingCustomer || existingCustomer.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot update customer outside your workspace' },
            403
          );
        }

        const updateData = {};
        if (name !== undefined) updateData.name = name.trim();
        if (phone !== undefined) updateData.phone = phone.trim();
        if (email !== undefined) updateData.email = email.trim();
        if (address !== undefined) updateData.address = address.trim();
        if (notes !== undefined) updateData.notes = notes.trim();

        const updatedCustomer = await tablesDB.updateRow({
          databaseId,
          tableId: customersTableId,
          rowId: customerId,
          data: updateData,
        });

        return res.json({ success: true, data: updatedCustomer });
      }

      case 'deleteCustomer': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { customerId } = payload;

        if (!customerId) {
          return res.json({ success: false, error: 'Customer ID is required for deletion' }, 400);
        }

        // Security verification: Verify customer row belongs to the verified workspace
        const existingCustomer = await tablesDB.getRow({
          databaseId,
          tableId: customersTableId,
          rowId: customerId,
        });

        if (!existingCustomer || existingCustomer.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot delete customer outside your workspace' },
            403
          );
        }

        await tablesDB.deleteRow({
          databaseId,
          tableId: customersTableId,
          rowId: customerId,
        });

        return res.json({ success: true, message: 'Customer deleted successfully' });
      }

      // -------------------------------------------------------------
      // LEAD OPERATIONS
      // -------------------------------------------------------------
      case 'listLeads': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { searchKeyword = '', status } = payload;

        // CRITICAL MULTI-TENANT QUERY: Enforced strictly by verified workspace_id and ordered newest first
        const queries = [
          Query.equal('workspace_id', verifiedWorkspaceId),
          Query.orderDesc('created_at'),
        ];

        if (status && status !== 'all') {
          queries.push(Query.equal('status', status));
        }

        const response = await tablesDB.listRows({
          databaseId,
          tableId: leadsTableId,
          queries,
        });

        let leads = response.rows || [];

        // Server-side keyword filtering if search term provided
        if (searchKeyword && searchKeyword.trim()) {
          const term = searchKeyword.toLowerCase().trim();
          leads = leads.filter(
            (l) =>
              (l.title && l.title.toLowerCase().includes(term)) ||
              (l.customer_name && l.customer_name.toLowerCase().includes(term)) ||
              (l.phone && l.phone.toLowerCase().includes(term)) ||
              (l.email && l.email.toLowerCase().includes(term)) ||
              (l.notes && l.notes.toLowerCase().includes(term))
          );
        }

        return res.json({ success: true, data: leads });
      }

      case 'createLead': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const {
          title,
          customer_name,
          phone = '',
          email = '',
          address = '',
          status,
          estimated_value,
          source,
          priority,
          notes = '',
        } = payload;

        if (!title || !title.trim()) {
          return res.json({ success: false, error: 'Lead title is required' }, 400);
        }

        if (!customer_name || !customer_name.trim()) {
          return res.json({ success: false, error: 'Customer name is required' }, 400);
        }

        // Defensive validation for enum values
        if (status !== undefined && status !== null && status !== '' && !VALID_LEAD_STATUSES.includes(status)) {
          return res.json(
            { success: false, error: `Invalid status. Must be one of: ${VALID_LEAD_STATUSES.join(', ')}` },
            400
          );
        }

        if (priority !== undefined && priority !== null && priority !== '' && !VALID_LEAD_PRIORITIES.includes(priority)) {
          return res.json(
            { success: false, error: `Invalid priority. Must be one of: ${VALID_LEAD_PRIORITIES.join(', ')}` },
            400
          );
        }

        if (source !== undefined && source !== null && source !== '' && !VALID_LEAD_SOURCES.includes(source)) {
          return res.json(
            { success: false, error: `Invalid source. Must be one of: ${VALID_LEAD_SOURCES.join(', ')}` },
            400
          );
        }

        const leadData = {
          title: title.trim(),
          customer_name: customer_name.trim(),
          status: status || 'new',
          priority: priority || 'medium',
          workspace_id: verifiedWorkspaceId,
          created_at: new Date().toISOString(),
        };

        if (phone && phone.trim()) leadData.phone = phone.trim();
        if (email && email.trim()) leadData.email = email.trim();
        if (address && address.trim()) leadData.address = address.trim();
        if (notes && notes.trim()) leadData.notes = notes.trim();
        if (source && source.trim()) leadData.source = source.trim();

        if (estimated_value !== undefined && estimated_value !== null && estimated_value !== '') {
          const parsedVal = Number(estimated_value);
          if (!isNaN(parsedVal)) {
            leadData.estimated_value = parsedVal;
          }
        }

        const newLead = await tablesDB.createRow({
          databaseId,
          tableId: leadsTableId,
          rowId: ID.unique(),
          data: leadData,
        });

        return res.json({ success: true, data: newLead });
      }

      case 'updateLead': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const {
          leadId,
          title,
          customer_name,
          phone,
          email,
          address,
          status,
          estimated_value,
          source,
          priority,
          notes,
        } = payload;

        if (!leadId) {
          return res.json({ success: false, error: 'Lead ID is required for update' }, 400);
        }

        // Defensive validation for enum values
        if (status !== undefined && (status === '' || !VALID_LEAD_STATUSES.includes(status))) {
          return res.json(
            { success: false, error: `Invalid status. Must be one of: ${VALID_LEAD_STATUSES.join(', ')}` },
            400
          );
        }

        if (priority !== undefined && (priority === '' || !VALID_LEAD_PRIORITIES.includes(priority))) {
          return res.json(
            { success: false, error: `Invalid priority. Must be one of: ${VALID_LEAD_PRIORITIES.join(', ')}` },
            400
          );
        }

        if (source !== undefined && source !== null && source !== '' && !VALID_LEAD_SOURCES.includes(source)) {
          return res.json(
            { success: false, error: `Invalid source. Must be one of: ${VALID_LEAD_SOURCES.join(', ')}` },
            400
          );
        }

        // Safe row retrieval preventing unhandled 404 exceptions or cross-tenant leaks
        let existingLead = null;
        try {
          existingLead = await tablesDB.getRow({
            databaseId,
            tableId: leadsTableId,
            rowId: leadId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Lead not found' }, 404);
        }

        if (!existingLead || existingLead.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot update lead outside your workspace' },
            403
          );
        }

        const updateData = {};
        if (title !== undefined) updateData.title = title.trim();
        if (customer_name !== undefined) updateData.customer_name = customer_name.trim();
        if (phone !== undefined) updateData.phone = phone ? phone.trim() : null;
        if (email !== undefined) updateData.email = email ? email.trim() : null;
        if (address !== undefined) updateData.address = address ? address.trim() : null;
        if (status !== undefined) updateData.status = status;
        if (priority !== undefined) updateData.priority = priority;
        if (source !== undefined) updateData.source = source ? source.trim() : null;
        if (notes !== undefined) updateData.notes = notes ? notes.trim() : null;

        if (estimated_value !== undefined) {
          updateData.estimated_value =
            estimated_value !== null && estimated_value !== '' ? Number(estimated_value) : null;
        }

        const updatedLead = await tablesDB.updateRow({
          databaseId,
          tableId: leadsTableId,
          rowId: leadId,
          data: updateData,
        });

        return res.json({ success: true, data: updatedLead });
      }

      case 'deleteLead': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { leadId } = payload;

        if (!leadId) {
          return res.json({ success: false, error: 'Lead ID is required for deletion' }, 400);
        }

        // Safe row retrieval preventing unhandled 404 exceptions or cross-tenant leaks
        let existingLead = null;
        try {
          existingLead = await tablesDB.getRow({
            databaseId,
            tableId: leadsTableId,
            rowId: leadId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Lead not found' }, 404);
        }

        if (!existingLead || existingLead.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot delete lead outside your workspace' },
            403
          );
        }

        await tablesDB.deleteRow({
          databaseId,
          tableId: leadsTableId,
          rowId: leadId,
        });

        return res.json({ success: true, message: 'Lead deleted successfully' });
      }

      // -------------------------------------------------------------
      // SERVICE CATALOG OPERATIONS
      // -------------------------------------------------------------
      case 'listServices': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { searchKeyword = '' } = payload;

        const queries = [
          Query.equal('workspace_id', verifiedWorkspaceId),
          Query.orderDesc('created_at'),
        ];

        const response = await tablesDB.listRows({
          databaseId,
          tableId: servicesTableId,
          queries,
        });

        let services = response.rows || [];

        if (searchKeyword && searchKeyword.trim()) {
          const term = searchKeyword.toLowerCase().trim();
          services = services.filter(
            (s) =>
              (s.name && s.name.toLowerCase().includes(term)) ||
              (s.description && s.description.toLowerCase().includes(term))
          );
        }

        return res.json({ success: true, data: services });
      }

      case 'createService': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { name, description = '', price, duration, active = true } = payload;

        if (!name || !name.trim()) {
          return res.json({ success: false, error: 'Service name is required' }, 400);
        }

        if (price === undefined || price === null || isNaN(Number(price))) {
          return res.json({ success: false, error: 'Valid service price is required' }, 400);
        }

        const serviceData = {
          name: name.trim(),
          price: Number(price),
          active: active !== false,
          workspace_id: verifiedWorkspaceId,
          created_at: new Date().toISOString(),
        };

        if (description && description.trim()) serviceData.description = description.trim();
        if (duration !== undefined && duration !== null && !isNaN(Number(duration))) {
          serviceData.duration = Math.round(Number(duration));
        }

        const newService = await tablesDB.createRow({
          databaseId,
          tableId: servicesTableId,
          rowId: ID.unique(),
          data: serviceData,
        });

        return res.json({ success: true, data: newService });
      }

      case 'updateService': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { serviceId, name, description, price, duration, active } = payload;

        if (!serviceId) {
          return res.json({ success: false, error: 'Service ID is required for update' }, 400);
        }

        let existingService = null;
        try {
          existingService = await tablesDB.getRow({
            databaseId,
            tableId: servicesTableId,
            rowId: serviceId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Service not found' }, 404);
        }

        if (!existingService || existingService.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot update service outside your workspace' },
            403
          );
        }

        const updateData = {};
        if (name !== undefined) updateData.name = name.trim();
        if (description !== undefined) updateData.description = description ? description.trim() : '';
        if (price !== undefined && !isNaN(Number(price))) updateData.price = Number(price);
        if (duration !== undefined) updateData.duration = duration !== null && !isNaN(Number(duration)) ? Math.round(Number(duration)) : 0;
        if (active !== undefined) updateData.active = Boolean(active);

        const updatedService = await tablesDB.updateRow({
          databaseId,
          tableId: servicesTableId,
          rowId: serviceId,
          data: updateData,
        });

        return res.json({ success: true, data: updatedService });
      }

      case 'deleteService': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { serviceId } = payload;

        if (!serviceId) {
          return res.json({ success: false, error: 'Service ID is required for deletion' }, 400);
        }

        let existingService = null;
        try {
          existingService = await tablesDB.getRow({
            databaseId,
            tableId: servicesTableId,
            rowId: serviceId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Service not found' }, 404);
        }

        if (!existingService || existingService.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot delete service outside your workspace' },
            403
          );
        }

        await tablesDB.deleteRow({
          databaseId,
          tableId: servicesTableId,
          rowId: serviceId,
        });

        return res.json({ success: true, message: 'Service deleted successfully' });
      }

      // -------------------------------------------------------------
      // TEAM & FIELD STAFF OPERATIONS
      // -------------------------------------------------------------
      case 'listTeamMembers': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { searchKeyword = '' } = payload;

        const queries = [
          Query.equal('workspace_id', verifiedWorkspaceId),
          Query.orderDesc('created_at'),
        ];

        const response = await tablesDB.listRows({
          databaseId,
          tableId: teamTableId,
          queries,
        });

        let members = response.rows || [];

        if (searchKeyword && searchKeyword.trim()) {
          const term = searchKeyword.toLowerCase().trim();
          members = members.filter(
            (m) =>
              (m.name && m.name.toLowerCase().includes(term)) ||
              (m.role && m.role.toLowerCase().includes(term)) ||
              (m.phone && m.phone.toLowerCase().includes(term)) ||
              (m.email && m.email.toLowerCase().includes(term))
          );
        }

        return res.json({ success: true, data: members });
      }

      case 'createTeamMember': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { name, role, phone = '', email = '', active = true } = payload;

        if (!name || !name.trim()) {
          return res.json({ success: false, error: 'Team member name is required' }, 400);
        }

        if (!role || !role.trim()) {
          return res.json({ success: false, error: 'Role is required' }, 400);
        }

        const memberData = {
          name: name.trim(),
          role: role.trim(),
          active: active !== false,
          workspace_id: verifiedWorkspaceId,
          created_at: new Date().toISOString(),
        };

        if (phone && phone.trim()) memberData.phone = phone.trim();
        if (email && email.trim()) memberData.email = email.trim();

        const newMember = await tablesDB.createRow({
          databaseId,
          tableId: teamTableId,
          rowId: ID.unique(),
          data: memberData,
        });

        return res.json({ success: true, data: newMember });
      }

      case 'updateTeamMember': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { memberId, name, role, phone, email, active } = payload;

        if (!memberId) {
          return res.json({ success: false, error: 'Member ID is required for update' }, 400);
        }

        let existingMember = null;
        try {
          existingMember = await tablesDB.getRow({
            databaseId,
            tableId: teamTableId,
            rowId: memberId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Team member not found' }, 404);
        }

        if (!existingMember || existingMember.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot update member outside your workspace' },
            403
          );
        }

        const updateData = {};
        if (name !== undefined) updateData.name = name.trim();
        if (role !== undefined) updateData.role = role.trim();
        if (phone !== undefined) updateData.phone = phone ? phone.trim() : '';
        if (email !== undefined) updateData.email = email ? email.trim() : '';
        if (active !== undefined) updateData.active = Boolean(active);

        const updatedMember = await tablesDB.updateRow({
          databaseId,
          tableId: teamTableId,
          rowId: memberId,
          data: updateData,
        });

        return res.json({ success: true, data: updatedMember });
      }

      case 'deleteTeamMember': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { memberId } = payload;

        if (!memberId) {
          return res.json({ success: false, error: 'Member ID is required for deletion' }, 400);
        }

        let existingMember = null;
        try {
          existingMember = await tablesDB.getRow({
            databaseId,
            tableId: teamTableId,
            rowId: memberId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Team member not found' }, 404);
        }

        if (!existingMember || existingMember.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot delete member outside your workspace' },
            403
          );
        }

        await tablesDB.deleteRow({
          databaseId,
          tableId: teamTableId,
          rowId: memberId,
        });

        return res.json({ success: true, message: 'Team member removed successfully' });
      }

      // -------------------------------------------------------------
      // JOBS & SCHEDULING OPERATIONS
      // -------------------------------------------------------------
      case 'listJobs': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { searchKeyword = '', status } = payload;

        const queries = [
          Query.equal('workspace_id', verifiedWorkspaceId),
          Query.orderDesc('scheduled_at'),
        ];

        if (status && status !== 'all') {
          queries.push(Query.equal('status', status));
        }

        const response = await tablesDB.listRows({
          databaseId,
          tableId: jobsTableId,
          queries,
        });

        let jobs = response.rows || [];

        if (searchKeyword && searchKeyword.trim()) {
          const term = searchKeyword.toLowerCase().trim();
          jobs = jobs.filter(
            (j) =>
              (j.title && j.title.toLowerCase().includes(term)) ||
              (j.customer_name && j.customer_name.toLowerCase().includes(term)) ||
              (j.service_name && j.service_name.toLowerCase().includes(term)) ||
              (j.assigned_name && j.assigned_name.toLowerCase().includes(term)) ||
              (j.address && j.address.toLowerCase().includes(term)) ||
              (j.notes && j.notes.toLowerCase().includes(term))
          );
        }

        return res.json({ success: true, data: jobs });
      }

      case 'createJob': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const {
          title,
          customer_id,
          service_id,
          assigned_to,
          scheduled_at,
          status = 'scheduled',
          priority = 'medium',
          address = '',
          notes = '',
          total_amount,
        } = payload;

        if (!title || !title.trim()) {
          return res.json({ success: false, error: 'Job title is required' }, 400);
        }

        if (!customer_id) {
          return res.json({ success: false, error: 'Customer is required for job creation' }, 400);
        }

        if (!scheduled_at) {
          return res.json({ success: false, error: 'Scheduled date and time are required' }, 400);
        }

        if (!VALID_JOB_STATUSES.includes(status)) {
          return res.json({ success: false, error: `Invalid job status: ${status}` }, 400);
        }

        // Validate Customer belongs to current workspace
        let customer = null;
        try {
          customer = await tablesDB.getRow({
            databaseId,
            tableId: customersTableId,
            rowId: customer_id,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Customer not found' }, 404);
        }

        if (!customer || customer.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Selected customer does not belong to your workspace' },
            403
          );
        }

        // Validate Service if provided
        let serviceName = '';
        if (service_id) {
          try {
            const service = await tablesDB.getRow({
              databaseId,
              tableId: servicesTableId,
              rowId: service_id,
            });
            if (!service || service.workspace_id !== verifiedWorkspaceId) {
              return res.json(
                { success: false, error: 'Forbidden: Selected service does not belong to your workspace' },
                403
              );
            }
            serviceName = service.name;
          } catch (err) {
            return res.json({ success: false, error: 'Selected service not found' }, 404);
          }
        }

        // Validate Assigned Team Member if provided
        let assignedName = '';
        if (assigned_to) {
          try {
            const member = await tablesDB.getRow({
              databaseId,
              tableId: teamTableId,
              rowId: assigned_to,
            });
            if (!member || member.workspace_id !== verifiedWorkspaceId) {
              return res.json(
                { success: false, error: 'Forbidden: Selected staff member does not belong to your workspace' },
                403
              );
            }
            assignedName = member.name;
          } catch (err) {
            return res.json({ success: false, error: 'Selected team member not found' }, 404);
          }
        }

        const jobData = {
          title: title.trim(),
          customer_id,
          customer_name: customer.name,
          scheduled_at: new Date(scheduled_at).toISOString(),
          status,
          priority: VALID_JOB_PRIORITIES.includes(priority) ? priority : 'medium',
          workspace_id: verifiedWorkspaceId,
          created_at: new Date().toISOString(),
        };

        if (service_id) {
          jobData.service_id = service_id;
          jobData.service_name = serviceName;
        }

        if (assigned_to) {
          jobData.assigned_to = assigned_to;
          jobData.assigned_name = assignedName;
        }

        if (address && address.trim()) jobData.address = address.trim();
        if (notes && notes.trim()) jobData.notes = notes.trim();
        if (total_amount !== undefined && total_amount !== null && !isNaN(Number(total_amount))) {
          jobData.total_amount = Number(total_amount);
        }

        const newJob = await tablesDB.createRow({
          databaseId,
          tableId: jobsTableId,
          rowId: ID.unique(),
          data: jobData,
        });

        return res.json({ success: true, data: newJob });
      }

      case 'updateJob': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const {
          jobId,
          title,
          customer_id,
          service_id,
          assigned_to,
          scheduled_at,
          status,
          priority,
          address,
          notes,
          total_amount,
        } = payload;

        if (!jobId) {
          return res.json({ success: false, error: 'Job ID is required for update' }, 400);
        }

        let existingJob = null;
        try {
          existingJob = await tablesDB.getRow({
            databaseId,
            tableId: jobsTableId,
            rowId: jobId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Job not found' }, 404);
        }

        if (!existingJob || existingJob.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot update job outside your workspace' },
            403
          );
        }

        const updateData = {};
        if (title !== undefined) updateData.title = title.trim();

        if (status !== undefined) {
          if (!VALID_JOB_STATUSES.includes(status)) {
            return res.json({ success: false, error: `Invalid job status: ${status}` }, 400);
          }
          updateData.status = status;
        }

        if (priority !== undefined) {
          updateData.priority = VALID_JOB_PRIORITIES.includes(priority) ? priority : 'medium';
        }

        if (scheduled_at !== undefined) {
          updateData.scheduled_at = new Date(scheduled_at).toISOString();
        }

        if (address !== undefined) updateData.address = address ? address.trim() : '';
        if (notes !== undefined) updateData.notes = notes ? notes.trim() : '';
        if (total_amount !== undefined) {
          updateData.total_amount = total_amount !== null && !isNaN(Number(total_amount)) ? Number(total_amount) : 0;
        }

        // Validate updated customer if passed
        if (customer_id && customer_id !== existingJob.customer_id) {
          try {
            const customer = await tablesDB.getRow({
              databaseId,
              tableId: customersTableId,
              rowId: customer_id,
            });
            if (!customer || customer.workspace_id !== verifiedWorkspaceId) {
              return res.json({ success: false, error: 'Forbidden: Customer outside workspace' }, 403);
            }
            updateData.customer_id = customer_id;
            updateData.customer_name = customer.name;
          } catch (err) {
            return res.json({ success: false, error: 'Customer not found' }, 404);
          }
        }

        // Validate updated service if passed
        if (service_id !== undefined) {
          if (service_id) {
            try {
              const service = await tablesDB.getRow({
                databaseId,
                tableId: servicesTableId,
                rowId: service_id,
              });
              if (!service || service.workspace_id !== verifiedWorkspaceId) {
                return res.json({ success: false, error: 'Forbidden: Service outside workspace' }, 403);
              }
              updateData.service_id = service_id;
              updateData.service_name = service.name;
            } catch (err) {
              return res.json({ success: false, error: 'Service not found' }, 404);
            }
          } else {
            updateData.service_id = '';
            updateData.service_name = '';
          }
        }

        // Validate updated staff if passed
        if (assigned_to !== undefined) {
          if (assigned_to) {
            try {
              const member = await tablesDB.getRow({
                databaseId,
                tableId: teamTableId,
                rowId: assigned_to,
              });
              if (!member || member.workspace_id !== verifiedWorkspaceId) {
                return res.json({ success: false, error: 'Forbidden: Staff outside workspace' }, 403);
              }
              updateData.assigned_to = assigned_to;
              updateData.assigned_name = member.name;
            } catch (err) {
              return res.json({ success: false, error: 'Team member not found' }, 404);
            }
          } else {
            updateData.assigned_to = '';
            updateData.assigned_name = '';
          }
        }

        const updatedJob = await tablesDB.updateRow({
          databaseId,
          tableId: jobsTableId,
          rowId: jobId,
          data: updateData,
        });

        return res.json({ success: true, data: updatedJob });
      }

      case 'deleteJob': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { jobId } = payload;

        if (!jobId) {
          return res.json({ success: false, error: 'Job ID is required for deletion' }, 400);
        }

        let existingJob = null;
        try {
          existingJob = await tablesDB.getRow({
            databaseId,
            tableId: jobsTableId,
            rowId: jobId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Job not found' }, 404);
        }

        if (!existingJob || existingJob.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot delete job outside your workspace' },
            403
          );
        }

        await tablesDB.deleteRow({
          databaseId,
          tableId: jobsTableId,
          rowId: jobId,
        });

        return res.json({ success: true, message: 'Job deleted successfully' });
      }

      // -------------------------------------------------------------
      // QUOTES & ESTIMATES OPERATIONS
      // -------------------------------------------------------------
      case 'listQuotes': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { searchKeyword = '', status } = payload;

        const queries = [
          Query.equal('workspace_id', verifiedWorkspaceId),
          Query.orderDesc('created_at'),
        ];

        if (status && status !== 'all') {
          queries.push(Query.equal('status', status));
        }

        const response = await tablesDB.listRows({
          databaseId,
          tableId: quotesTableId,
          queries,
        });

        let quotes = response.rows || [];

        if (searchKeyword && searchKeyword.trim()) {
          const term = searchKeyword.toLowerCase().trim();
          quotes = quotes.filter(
            (q) =>
              (q.quote_number && q.quote_number.toLowerCase().includes(term)) ||
              (q.customer_name && q.customer_name.toLowerCase().includes(term)) ||
              (q.notes && q.notes.toLowerCase().includes(term))
          );
        }

        return res.json({ success: true, data: quotes });
      }

      case 'createQuote': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { customer_id, job_id, line_items, tax, valid_until, notes = '', status = 'draft' } = payload;

        if (!customer_id) {
          return res.json({ success: false, error: 'Customer is required for quote creation' }, 400);
        }

        if (!Array.isArray(line_items) || line_items.length === 0) {
          return res.json({ success: false, error: 'At least one line item is required' }, 400);
        }

        // Validate Customer belongs to workspace
        let customer = null;
        try {
          customer = await tablesDB.getRow({
            databaseId,
            tableId: customersTableId,
            rowId: customer_id,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Customer not found' }, 404);
        }

        if (!customer || customer.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Selected customer does not belong to your workspace' },
            403
          );
        }

        // Server-Side Total Calculation: NEVER trust totals from frontend
        let subtotal = 0;
        const sanitizedItems = line_items.map((item) => {
          const qty = Math.max(1, Number(item.quantity) || 1);
          const prc = Math.max(0, Number(item.unit_price) || 0);
          const lineTotal = Math.round(qty * prc * 100) / 100;
          subtotal += lineTotal;
          return {
            description: String(item.description || 'Service Work').trim(),
            quantity: qty,
            unit_price: prc,
            total: lineTotal,
          };
        });

        subtotal = Math.round(subtotal * 100) / 100;
        const taxAmount = tax !== undefined && !isNaN(Number(tax)) ? Math.round(Number(tax) * 100) / 100 : 0;
        const total = Math.round((subtotal + taxAmount) * 100) / 100;

        const quoteNumber = `QT-${Date.now().toString().slice(-6)}`;

        const quoteData = {
          quote_number: quoteNumber,
          customer_id,
          customer_name: customer.name,
          line_items: JSON.stringify(sanitizedItems),
          subtotal,
          tax: taxAmount,
          total,
          status: VALID_QUOTE_STATUSES.includes(status) ? status : 'draft',
          workspace_id: verifiedWorkspaceId,
          created_at: new Date().toISOString(),
        };

        if (job_id) {
          try {
            const job = await tablesDB.getRow({
              databaseId,
              tableId: jobsTableId,
              rowId: job_id,
            });
            if (!job || job.workspace_id !== verifiedWorkspaceId) {
              return res.json(
                { success: false, error: 'Forbidden: Selected job does not belong to your workspace' },
                403
              );
            }
            quoteData.job_id = job_id;
          } catch (err) {
            return res.json({ success: false, error: 'Selected job not found' }, 404);
          }
        }
        if (valid_until) quoteData.valid_until = new Date(valid_until).toISOString();
        if (notes && notes.trim()) quoteData.notes = notes.trim();

        const newQuote = await tablesDB.createRow({
          databaseId,
          tableId: quotesTableId,
          rowId: ID.unique(),
          data: quoteData,
        });

        return res.json({ success: true, data: newQuote });
      }

      case 'updateQuote': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { quoteId, customer_id, job_id, line_items, tax, valid_until, notes, status } = payload;

        if (!quoteId) {
          return res.json({ success: false, error: 'Quote ID is required for update' }, 400);
        }

        let existingQuote = null;
        try {
          existingQuote = await tablesDB.getRow({
            databaseId,
            tableId: quotesTableId,
            rowId: quoteId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Quote not found' }, 404);
        }

        if (!existingQuote || existingQuote.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot update quote outside your workspace' },
            403
          );
        }

        const updateData = {};

        if (customer_id && customer_id !== existingQuote.customer_id) {
          const customer = await tablesDB.getRow({
            databaseId,
            tableId: customersTableId,
            rowId: customer_id,
          });
          if (!customer || customer.workspace_id !== verifiedWorkspaceId) {
            return res.json({ success: false, error: 'Forbidden: Customer outside workspace' }, 403);
          }
          updateData.customer_id = customer_id;
          updateData.customer_name = customer.name;
        }

        if (job_id !== undefined) {
          if (job_id) {
            try {
              const job = await tablesDB.getRow({
                databaseId,
                tableId: jobsTableId,
                rowId: job_id,
              });
              if (!job || job.workspace_id !== verifiedWorkspaceId) {
                return res.json(
                  { success: false, error: 'Forbidden: Selected job does not belong to your workspace' },
                  403
                );
              }
              updateData.job_id = job_id;
            } catch (err) {
              return res.json({ success: false, error: 'Selected job not found' }, 404);
            }
          } else {
            updateData.job_id = '';
          }
        }
        if (status !== undefined && VALID_QUOTE_STATUSES.includes(status)) updateData.status = status;
        if (valid_until !== undefined) updateData.valid_until = valid_until ? new Date(valid_until).toISOString() : '';
        if (notes !== undefined) updateData.notes = notes ? notes.trim() : '';

        if (Array.isArray(line_items)) {
          let subtotal = 0;
          const sanitizedItems = line_items.map((item) => {
            const qty = Math.max(1, Number(item.quantity) || 1);
            const prc = Math.max(0, Number(item.unit_price) || 0);
            const lineTotal = Math.round(qty * prc * 100) / 100;
            subtotal += lineTotal;
            return {
              description: String(item.description || 'Service Work').trim(),
              quantity: qty,
              unit_price: prc,
              total: lineTotal,
            };
          });

          subtotal = Math.round(subtotal * 100) / 100;
          const taxAmount = tax !== undefined && !isNaN(Number(tax)) ? Math.round(Number(tax) * 100) / 100 : (existingQuote.tax || 0);
          const total = Math.round((subtotal + taxAmount) * 100) / 100;

          updateData.line_items = JSON.stringify(sanitizedItems);
          updateData.subtotal = subtotal;
          updateData.tax = taxAmount;
          updateData.total = total;
        }

        const updatedQuote = await tablesDB.updateRow({
          databaseId,
          tableId: quotesTableId,
          rowId: quoteId,
          data: updateData,
        });

        return res.json({ success: true, data: updatedQuote });
      }

      case 'convertQuoteToInvoice': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { quoteId } = payload;

        if (!quoteId) {
          return res.json({ success: false, error: 'Quote ID is required for conversion' }, 400);
        }

        let existingQuote = null;
        try {
          existingQuote = await tablesDB.getRow({
            databaseId,
            tableId: quotesTableId,
            rowId: quoteId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Quote not found' }, 404);
        }

        if (!existingQuote || existingQuote.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot convert quote outside your workspace' },
            403
          );
        }

        // Mark quote as converted
        await tablesDB.updateRow({
          databaseId,
          tableId: quotesTableId,
          rowId: quoteId,
          data: { status: 'converted' },
        });

        // Create new invoice from quote details
        const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
        const dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

        const invCols = await getTableColumns(invoicesTableId);
        const invoiceData = {
          invoice_number: invoiceNumber,
          customer_id: existingQuote.customer_id,
          customer_name: existingQuote.customer_name,
          quote_id: quoteId,
          line_items: existingQuote.line_items,
          subtotal: existingQuote.subtotal,
          tax: existingQuote.tax || 0,
          total: existingQuote.total,
          due_date: dueDate,
          status: 'sent',
          workspace_id: verifiedWorkspaceId,
          created_at: new Date().toISOString(),
        };

        if (invCols) {
          if (invCols.has('amount_paid')) invoiceData.amount_paid = 0;
          if (invCols.has('paid_amount')) invoiceData.paid_amount = 0;
          if (invCols.has('balance')) invoiceData.balance = existingQuote.total;
        } else {
          invoiceData.amount_paid = 0;
        }

        if (existingQuote.job_id) invoiceData.job_id = existingQuote.job_id;
        if (existingQuote.notes) invoiceData.notes = `Created from Quote ${existingQuote.quote_number}. ${existingQuote.notes}`;

        const newInvoice = await safeCreateRow(invoicesTableId, invoiceData);

        return res.json({ success: true, data: normalizeInvoice(newInvoice) });
      }

      case 'deleteQuote': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { quoteId } = payload;

        if (!quoteId) {
          return res.json({ success: false, error: 'Quote ID is required for deletion' }, 400);
        }

        let existingQuote = null;
        try {
          existingQuote = await tablesDB.getRow({
            databaseId,
            tableId: quotesTableId,
            rowId: quoteId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Quote not found' }, 404);
        }

        if (!existingQuote || existingQuote.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot delete quote outside your workspace' },
            403
          );
        }

        await tablesDB.deleteRow({
          databaseId,
          tableId: quotesTableId,
          rowId: quoteId,
        });

        return res.json({ success: true, message: 'Quote deleted successfully' });
      }

      // -------------------------------------------------------------
      // INVOICES OPERATIONS
      // -------------------------------------------------------------
      case 'listInvoices': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { searchKeyword = '', status } = payload;

        const queries = [
          Query.equal('workspace_id', verifiedWorkspaceId),
          Query.orderDesc('created_at'),
        ];

        if (status && status !== 'all') {
          queries.push(Query.equal('status', status));
        }

        const [invoicesResponse, allPayments] = await Promise.all([
          tablesDB.listRows({
            databaseId,
            tableId: invoicesTableId,
            queries,
          }),
          getAllWorkspacePayments(verifiedWorkspaceId),
        ]);

        const paidByInvoice = {};
        for (const p of allPayments) {
          const invId = p.invoice_id || p.invoiceId;
          if (invId) {
            paidByInvoice[invId] = Math.round(((paidByInvoice[invId] || 0) + (Number(p.amount) || 0)) * 100) / 100;
          }
        }

        let invoices = (invoicesResponse.rows || []).map((inv) =>
          normalizeInvoice(inv, paidByInvoice[inv.$id] !== undefined ? paidByInvoice[inv.$id] : null)
        );

        if (searchKeyword && searchKeyword.trim()) {
          const term = searchKeyword.toLowerCase().trim();
          invoices = invoices.filter(
            (inv) =>
              (inv.invoice_number && inv.invoice_number.toLowerCase().includes(term)) ||
              (inv.customer_name && inv.customer_name.toLowerCase().includes(term)) ||
              (inv.notes && inv.notes.toLowerCase().includes(term))
          );
        }

        return res.json({ success: true, data: invoices });
      }

      case 'getInvoice': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { invoiceId } = payload;

        if (!invoiceId) {
          return res.json({ success: false, error: 'Invoice ID is required' }, 400);
        }

        let invoice = null;
        try {
          invoice = await tablesDB.getRow({
            databaseId,
            tableId: invoicesTableId,
            rowId: invoiceId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Invoice not found' }, 404);
        }

        if (!invoice || invoice.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot access invoice outside your workspace' },
            403
          );
        }

        const relatedPayments = await getInvoicePayments(verifiedWorkspaceId, invoiceId);
        let actualPaid = 0;
        if (relatedPayments.length > 0) {
          actualPaid = relatedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
          actualPaid = Math.round(actualPaid * 100) / 100;
        } else {
          const p1 = Number(invoice.paid_amount);
          const p2 = Number(invoice.amount_paid);
          actualPaid = Math.max(isNaN(p1) ? 0 : p1, isNaN(p2) ? 0 : p2);
        }

        const normalized = normalizeInvoice(invoice, actualPaid);
        return res.json({ success: true, data: normalized });
      }

      case 'createInvoice': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { customer_id, job_id, quote_id, line_items, tax, due_date, notes = '', status = 'sent' } = payload;

        if (!customer_id) {
          return res.json({ success: false, error: 'Customer is required for invoice creation' }, 400);
        }

        if (!Array.isArray(line_items) || line_items.length === 0) {
          return res.json({ success: false, error: 'At least one line item is required' }, 400);
        }

        // Validate Customer belongs to workspace
        let customer = null;
        try {
          customer = await tablesDB.getRow({
            databaseId,
            tableId: customersTableId,
            rowId: customer_id,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Customer not found' }, 404);
        }

        if (!customer || customer.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Selected customer does not belong to your workspace' },
            403
          );
        }

        // Server-Side Total Calculation: NEVER trust totals from frontend
        let subtotal = 0;
        const sanitizedItems = line_items.map((item) => {
          const qty = Math.max(1, Number(item.quantity) || 1);
          const prc = Math.max(0, Number(item.unit_price) || 0);
          const lineTotal = Math.round(qty * prc * 100) / 100;
          subtotal += lineTotal;
          return {
            description: String(item.description || 'Service Work').trim(),
            quantity: qty,
            unit_price: prc,
            total: lineTotal,
          };
        });

        subtotal = Math.round(subtotal * 100) / 100;
        const taxAmount = tax !== undefined && !isNaN(Number(tax)) ? Math.round(Number(tax) * 100) / 100 : 0;
        const total = Math.round((subtotal + taxAmount) * 100) / 100;

        const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;

        const invCols = await getTableColumns(invoicesTableId);
        const invoiceData = {
          invoice_number: invoiceNumber,
          customer_id,
          customer_name: customer.name,
          line_items: JSON.stringify(sanitizedItems),
          subtotal,
          tax: taxAmount,
          total,
          status: VALID_INVOICE_STATUSES.includes(status) ? status : 'sent',
          workspace_id: verifiedWorkspaceId,
          created_at: new Date().toISOString(),
        };

        if (invCols) {
          if (invCols.has('amount_paid')) invoiceData.amount_paid = 0;
          if (invCols.has('paid_amount')) invoiceData.paid_amount = 0;
          if (invCols.has('balance')) invoiceData.balance = total;
        } else {
          invoiceData.amount_paid = 0;
        }

        if (job_id) {
          try {
            const job = await tablesDB.getRow({
              databaseId,
              tableId: jobsTableId,
              rowId: job_id,
            });
            if (!job || job.workspace_id !== verifiedWorkspaceId) {
              return res.json(
                { success: false, error: 'Forbidden: Selected job does not belong to your workspace' },
                403
              );
            }
            invoiceData.job_id = job_id;
          } catch (err) {
            return res.json({ success: false, error: 'Selected job not found' }, 404);
          }
        }

        if (quote_id) {
          try {
            const quote = await tablesDB.getRow({
              databaseId,
              tableId: quotesTableId,
              rowId: quote_id,
            });
            if (!quote || quote.workspace_id !== verifiedWorkspaceId) {
              return res.json(
                { success: false, error: 'Forbidden: Selected quote does not belong to your workspace' },
                403
              );
            }
            invoiceData.quote_id = quote_id;
          } catch (err) {
            return res.json({ success: false, error: 'Selected quote not found' }, 404);
          }
        }

        if (due_date) invoiceData.due_date = new Date(due_date).toISOString();
        if (notes && notes.trim()) invoiceData.notes = notes.trim();

        const newInvoice = await safeCreateRow(invoicesTableId, invoiceData);

        return res.json({ success: true, data: normalizeInvoice(newInvoice) });
      }

      case 'updateInvoice': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { invoiceId, customer_id, job_id, line_items, tax, due_date, notes, status } = payload;

        if (!invoiceId) {
          return res.json({ success: false, error: 'Invoice ID is required for update' }, 400);
        }

        let existingInvoice = null;
        try {
          existingInvoice = await tablesDB.getRow({
            databaseId,
            tableId: invoicesTableId,
            rowId: invoiceId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Invoice not found' }, 404);
        }

        if (!existingInvoice || existingInvoice.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot update invoice outside your workspace' },
            403
          );
        }

        const updateData = {};

        if (customer_id && customer_id !== existingInvoice.customer_id) {
          const customer = await tablesDB.getRow({
            databaseId,
            tableId: customersTableId,
            rowId: customer_id,
          });
          if (!customer || customer.workspace_id !== verifiedWorkspaceId) {
            return res.json({ success: false, error: 'Forbidden: Customer outside workspace' }, 403);
          }
          updateData.customer_id = customer_id;
          updateData.customer_name = customer.name;
        }

        if (job_id !== undefined) {
          if (job_id) {
            try {
              const job = await tablesDB.getRow({
                databaseId,
                tableId: jobsTableId,
                rowId: job_id,
              });
              if (!job || job.workspace_id !== verifiedWorkspaceId) {
                return res.json(
                  { success: false, error: 'Forbidden: Selected job does not belong to your workspace' },
                  403
                );
              }
              updateData.job_id = job_id;
            } catch (err) {
              return res.json({ success: false, error: 'Selected job not found' }, 404);
            }
          } else {
            updateData.job_id = '';
          }
        }

        if (status !== undefined && VALID_INVOICE_STATUSES.includes(status)) updateData.status = status;
        if (due_date !== undefined) updateData.due_date = due_date ? new Date(due_date).toISOString() : '';
        if (notes !== undefined) updateData.notes = notes ? notes.trim() : '';

        if (Array.isArray(line_items)) {
          let subtotal = 0;
          const sanitizedItems = line_items.map((item) => {
            const qty = Math.max(1, Number(item.quantity) || 1);
            const prc = Math.max(0, Number(item.unit_price) || 0);
            const lineTotal = Math.round(qty * prc * 100) / 100;
            subtotal += lineTotal;
            return {
              description: String(item.description || 'Service Work').trim(),
              quantity: qty,
              unit_price: prc,
              total: lineTotal,
            };
          });

          subtotal = Math.round(subtotal * 100) / 100;
          const taxAmount = tax !== undefined && !isNaN(Number(tax)) ? Math.round(Number(tax) * 100) / 100 : (existingInvoice.tax || 0);
          const total = Math.round((subtotal + taxAmount) * 100) / 100;

          // Retrieve authoritative paid amount from payments table
          const relatedPayments = await getInvoicePayments(verifiedWorkspaceId, invoiceId);
          let actualPaid = 0;
          if (relatedPayments.length > 0) {
            actualPaid = relatedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
            actualPaid = Math.round(actualPaid * 100) / 100;
          } else {
            const p1 = Number(existingInvoice.paid_amount);
            const p2 = Number(existingInvoice.amount_paid);
            actualPaid = Math.max(isNaN(p1) ? 0 : p1, isNaN(p2) ? 0 : p2);
          }

          const balance = Math.max(0, Math.round((total - actualPaid) * 100) / 100);

          updateData.line_items = JSON.stringify(sanitizedItems);
          updateData.subtotal = subtotal;
          updateData.tax = taxAmount;
          updateData.total = total;

          const invCols = await getTableColumns(invoicesTableId);
          if (invCols) {
            if (invCols.has('amount_paid')) updateData.amount_paid = actualPaid;
            if (invCols.has('paid_amount')) updateData.paid_amount = actualPaid;
            if (invCols.has('balance')) updateData.balance = balance;
            if (!invCols.has('amount_paid') && !invCols.has('paid_amount') && !invCols.has('balance')) {
              updateData.amount_paid = actualPaid;
              updateData.paid_amount = actualPaid;
              updateData.balance = balance;
            }
          } else {
            updateData.amount_paid = actualPaid;
            updateData.paid_amount = actualPaid;
            updateData.balance = balance;
          }

          if (balance <= 0 && total > 0) {
            updateData.status = 'paid';
          } else if (actualPaid > 0 && balance > 0) {
            updateData.status = 'partial';
          }
        }

        const updatedInvoice = await safeUpdateRow(invoicesTableId, invoiceId, updateData);

        // Fetch actual paid total for return payload
        const returnRelPayments = await getInvoicePayments(verifiedWorkspaceId, invoiceId);
        let returnPaid = 0;
        if (returnRelPayments.length > 0) {
          returnPaid = returnRelPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
          returnPaid = Math.round(returnPaid * 100) / 100;
        } else {
          const p1 = Number(updatedInvoice.paid_amount);
          const p2 = Number(updatedInvoice.amount_paid);
          returnPaid = Math.max(isNaN(p1) ? 0 : p1, isNaN(p2) ? 0 : p2);
        }

        return res.json({ success: true, data: normalizeInvoice(updatedInvoice, returnPaid) });
      }

      case 'deleteInvoice': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { invoiceId } = payload;

        if (!invoiceId) {
          return res.json({ success: false, error: 'Invoice ID is required for deletion' }, 400);
        }

        let existingInvoice = null;
        try {
          existingInvoice = await tablesDB.getRow({
            databaseId,
            tableId: invoicesTableId,
            rowId: invoiceId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Invoice not found' }, 404);
        }

        if (!existingInvoice || existingInvoice.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot delete invoice outside your workspace' },
            403
          );
        }

        await tablesDB.deleteRow({
          databaseId,
          tableId: invoicesTableId,
          rowId: invoiceId,
        });

        return res.json({ success: true, message: 'Invoice deleted successfully' });
      }

      // -------------------------------------------------------------
      // PAYMENTS & TRANSACTIONS OPERATIONS
      // -------------------------------------------------------------
      case 'listPayments': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { searchKeyword = '' } = payload;

        const queries = [
          Query.equal('workspace_id', verifiedWorkspaceId),
          Query.orderDesc('created_at'),
        ];

        const response = await tablesDB.listRows({
          databaseId,
          tableId: paymentsTableId,
          queries,
        });

        let payments = response.rows || [];

        // Normalize all payment records for frontend consumption
        let normalizedPayments = await Promise.all(payments.map(normalizePayment));

        if (searchKeyword && searchKeyword.trim()) {
          const term = searchKeyword.toLowerCase().trim();
          normalizedPayments = normalizedPayments.filter(
            (p) =>
              (p.payment_number && p.payment_number.toLowerCase().includes(term)) ||
              (p.invoice_number && p.invoice_number.toLowerCase().includes(term)) ||
              (p.customer_name && p.customer_name.toLowerCase().includes(term)) ||
              (p.reference && p.reference.toLowerCase().includes(term)) ||
              (p.notes && p.notes.toLowerCase().includes(term))
          );
        }

        return res.json({ success: true, data: normalizedPayments });
      }

      case 'createPayment': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const {
          invoice_id,
          amount,
          payment_method = 'credit_card',
          payment_date,
          reference = '',
          notes = '',
        } = payload;

        if (!invoice_id) {
          return res.json({ success: false, error: 'Invoice ID is required' }, 400);
        }

        const payAmount = Number(amount);
        if (isNaN(payAmount) || payAmount <= 0) {
          return res.json({ success: false, error: 'Valid payment amount greater than zero is required' }, 400);
        }

        if (!VALID_PAYMENT_METHODS.includes(payment_method)) {
          return res.json({ success: false, error: `Invalid payment method: ${payment_method}` }, 400);
        }

        // Validate invoice belongs to this workspace
        let invoice = null;
        try {
          invoice = await tablesDB.getRow({
            databaseId,
            tableId: invoicesTableId,
            rowId: invoice_id,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Invoice not found' }, 404);
        }

        if (!invoice || invoice.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot apply payment to invoice outside your workspace' },
            403
          );
        }

        // Derive customer_id from the verified invoice server-side
        const customerId = invoice.customer_id || invoice.customerId || payload.customer_id;
        if (!customerId) {
          return res.json(
            { success: false, error: 'Cannot record payment: Selected invoice does not have an associated customer' },
            400
          );
        }

        const customerName = invoice.customer_name || invoice.customerName || payload.customer_name || '';
        const invoiceNumber = invoice.invoice_number || invoice.invoiceNumber || `INV-${invoice.$id.slice(0, 6)}`;
        const paymentNumber = `PAY-${Date.now().toString().slice(-6)}`;
        const paymentDateVal = payment_date ? new Date(payment_date).toISOString() : new Date().toISOString();

        // Calculate and validate payment against invoice remaining balance
        const existingPayments = await getInvoicePayments(verifiedWorkspaceId, invoice_id);
        let currentPaid = 0;
        if (existingPayments.length > 0) {
          const sumExisting = existingPayments.reduce(
            (acc, curr) => acc + (Number(curr.amount) || 0),
            0
          );
          currentPaid = Math.round(sumExisting * 100) / 100;
        } else {
          const p1 = Number(invoice.paid_amount);
          const p2 = Number(invoice.amount_paid);
          currentPaid = Math.max(isNaN(p1) ? 0 : p1, isNaN(p2) ? 0 : p2);
        }

        const invoiceTotal = Number(invoice.total) || 0;
        const currentBalance = Math.max(0, Math.round((invoiceTotal - currentPaid) * 100) / 100);

        if (invoiceTotal > 0 && currentBalance <= 0) {
          return res.json(
            { success: false, error: 'This invoice has already been fully paid' },
            400
          );
        }

        if (invoiceTotal > 0 && payAmount > currentBalance + 0.009) {
          return res.json(
            {
              success: false,
              error: `Payment amount ($${payAmount.toFixed(2)}) exceeds remaining invoice balance ($${currentBalance.toFixed(2)})`,
            },
            400
          );
        }

        const payCols = await getTableColumns(paymentsTableId);

        const paymentData = {
          invoice_id,
          customer_id: customerId,
          amount: Math.round(payAmount * 100) / 100,
          workspace_id: verifiedWorkspaceId,
          created_at: new Date().toISOString(),
        };

        if (payCols) {
          if (payCols.has('customer_id')) paymentData.customer_id = customerId;
          if (payCols.has('method')) paymentData.method = payment_method;
          if (payCols.has('payment_method')) paymentData.payment_method = payment_method;
          if (!payCols.has('method') && !payCols.has('payment_method')) {
            paymentData.payment_method = payment_method;
            paymentData.method = payment_method;
          }
          if (payCols.has('payment_number')) paymentData.payment_number = paymentNumber;
          if (payCols.has('invoice_number')) paymentData.invoice_number = invoiceNumber;
          if (payCols.has('customer_name') && customerName) paymentData.customer_name = customerName;
          if (payCols.has('payment_date')) paymentData.payment_date = paymentDateVal;
          if (payCols.has('reference') && reference && reference.trim()) paymentData.reference = reference.trim();
          if (payCols.has('notes') && notes && notes.trim()) paymentData.notes = notes.trim();
        } else {
          paymentData.payment_method = payment_method;
          paymentData.method = payment_method;
          paymentData.payment_number = paymentNumber;
          paymentData.invoice_number = invoiceNumber;
          if (customerName) paymentData.customer_name = customerName;
          paymentData.payment_date = paymentDateVal;
          if (reference && reference.trim()) paymentData.reference = reference.trim();
          if (notes && notes.trim()) paymentData.notes = notes.trim();
        }

        const newPayment = await safeCreateRow(paymentsTableId, paymentData);

        // Recalculate authoritative total paid from payment ledger without double-counting
        const allPayments = await getInvoicePayments(verifiedWorkspaceId, invoice_id);
        const paymentIds = new Set(allPayments.map((p) => p.$id));
        let totalPaidSum = allPayments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
        if (newPayment && newPayment.$id && !paymentIds.has(newPayment.$id)) {
          totalPaidSum += (Number(newPayment.amount) || payAmount);
        }
        const newTotalPaid = Math.round(totalPaidSum * 100) / 100;
        const newBalance = Math.max(0, Math.round((invoiceTotal - newTotalPaid) * 100) / 100);
        const newStatus = (newBalance <= 0 && invoiceTotal > 0) ? 'paid' : (newTotalPaid > 0 ? 'partial' : 'sent');

        const invCols = await getTableColumns(invoicesTableId);
        const invoiceUpdateData = { status: newStatus };
        if (invCols) {
          if (invCols.has('amount_paid')) invoiceUpdateData.amount_paid = newTotalPaid;
          if (invCols.has('paid_amount')) invoiceUpdateData.paid_amount = newTotalPaid;
          if (invCols.has('balance')) invoiceUpdateData.balance = newBalance;
          if (!invCols.has('amount_paid') && !invCols.has('paid_amount') && !invCols.has('balance')) {
            invoiceUpdateData.amount_paid = newTotalPaid;
            invoiceUpdateData.paid_amount = newTotalPaid;
            invoiceUpdateData.balance = newBalance;
          }
        } else {
          invoiceUpdateData.amount_paid = newTotalPaid;
          invoiceUpdateData.paid_amount = newTotalPaid;
          invoiceUpdateData.balance = newBalance;
        }

        const updatedInvoice = await safeUpdateRow(invoicesTableId, invoice_id, invoiceUpdateData);

        const normalizedPayment = await normalizePayment(newPayment);
        const normalizedInvoice = normalizeInvoice(updatedInvoice || invoice, newTotalPaid);
        return res.json({
          success: true,
          data: {
            ...normalizedPayment,
            invoice: normalizedInvoice,
          },
          invoice: normalizedInvoice,
        });
      }

      case 'updatePayment': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { paymentId, amount, payment_method, payment_date, reference, notes } = payload;

        if (!paymentId) {
          return res.json({ success: false, error: 'Payment ID is required for update' }, 400);
        }

        let existingPayment = null;
        try {
          existingPayment = await tablesDB.getRow({
            databaseId,
            tableId: paymentsTableId,
            rowId: paymentId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Payment record not found' }, 404);
        }

        if (!existingPayment || existingPayment.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot update payment outside your workspace' },
            403
          );
        }

        const payCols = await getTableColumns(paymentsTableId);
        const updateData = {};
        if (payment_method !== undefined) {
          if (!VALID_PAYMENT_METHODS.includes(payment_method)) {
            return res.json({ success: false, error: `Invalid payment method: ${payment_method}` }, 400);
          }
          if (payCols) {
            if (payCols.has('method')) updateData.method = payment_method;
            if (payCols.has('payment_method')) updateData.payment_method = payment_method;
            if (!payCols.has('method') && !payCols.has('payment_method')) {
              updateData.method = payment_method;
              updateData.payment_method = payment_method;
            }
          } else {
            updateData.method = payment_method;
            updateData.payment_method = payment_method;
          }
        }

        if (payment_date !== undefined) {
          updateData.payment_date = payment_date ? new Date(payment_date).toISOString() : new Date().toISOString();
        }

        if (reference !== undefined) {
          updateData.reference = reference ? reference.trim() : '';
        }

        if (notes !== undefined) {
          updateData.notes = notes ? notes.trim() : '';
        }

        // Handle amount change & balance update on the linked invoice
        if (amount !== undefined) {
          const newAmount = Number(amount);
          if (isNaN(newAmount) || newAmount <= 0) {
            return res.json({ success: false, error: 'Valid payment amount greater than zero is required' }, 400);
          }

          if (existingPayment.invoice_id) {
            try {
              const invoice = await tablesDB.getRow({
                databaseId,
                tableId: invoicesTableId,
                rowId: existingPayment.invoice_id,
              });

              if (invoice && invoice.workspace_id === verifiedWorkspaceId) {
                // Query all payments for this invoice to recalculate true paid total
                const relPayments = await getInvoicePayments(verifiedWorkspaceId, existingPayment.invoice_id);

                let otherPaymentsSum = 0;
                for (const p of relPayments) {
                  if (p.$id !== paymentId) {
                    otherPaymentsSum += (Number(p.amount) || 0);
                  }
                }
                const newPaid = Math.round((otherPaymentsSum + newAmount) * 100) / 100;
                const invoiceTotal = Number(invoice.total) || 0;
                const newBalance = Math.max(0, Math.round((invoiceTotal - newPaid) * 100) / 100);
                const newStatus = (newBalance <= 0 && invoiceTotal > 0) ? 'paid' : (newPaid > 0 ? 'partial' : 'sent');

                const invCols = await getTableColumns(invoicesTableId);
                const invoiceUpdateData = { status: newStatus };
                if (invCols) {
                  if (invCols.has('amount_paid')) invoiceUpdateData.amount_paid = newPaid;
                  if (invCols.has('paid_amount')) invoiceUpdateData.paid_amount = newPaid;
                  if (invCols.has('balance')) invoiceUpdateData.balance = newBalance;
                  if (!invCols.has('amount_paid') && !invCols.has('paid_amount') && !invCols.has('balance')) {
                    invoiceUpdateData.amount_paid = newPaid;
                    invoiceUpdateData.paid_amount = newPaid;
                    invoiceUpdateData.balance = newBalance;
                  }
                } else {
                  invoiceUpdateData.amount_paid = newPaid;
                  invoiceUpdateData.paid_amount = newPaid;
                  invoiceUpdateData.balance = newBalance;
                }

                await safeUpdateRow(invoicesTableId, invoice.$id, invoiceUpdateData);
              }
            } catch (err) {
              // Ignore invoice update if invoice was not found
            }
          }

          updateData.amount = Math.round(newAmount * 100) / 100;
        }

        const updatedPayment = await safeUpdateRow(paymentsTableId, paymentId, updateData);
        const normalized = await normalizePayment(updatedPayment);
        return res.json({ success: true, data: normalized });
      }

      case 'deletePayment': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { paymentId } = payload;

        if (!paymentId) {
          return res.json({ success: false, error: 'Payment ID is required for deletion' }, 400);
        }

        let existingPayment = null;
        try {
          existingPayment = await tablesDB.getRow({
            databaseId,
            tableId: paymentsTableId,
            rowId: paymentId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Payment record not found' }, 404);
        }

        if (!existingPayment || existingPayment.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot delete payment outside your workspace' },
            403
          );
        }

        // Reverse the balance on the linked invoice if it exists
        if (existingPayment.invoice_id) {
          try {
            const invoice = await tablesDB.getRow({
              databaseId,
              tableId: invoicesTableId,
              rowId: existingPayment.invoice_id,
            });

            if (invoice && invoice.workspace_id === verifiedWorkspaceId) {
              const relPayments = await getInvoicePayments(verifiedWorkspaceId, existingPayment.invoice_id);

              let remainingPaidSum = 0;
              for (const p of relPayments) {
                if (p.$id !== paymentId) {
                  remainingPaidSum += (Number(p.amount) || 0);
                }
              }
              const reversedPaid = Math.round(remainingPaidSum * 100) / 100;
              const invoiceTotal = Number(invoice.total) || 0;
              const reversedBalance = Math.max(0, Math.round((invoiceTotal - reversedPaid) * 100) / 100);
              const reversedStatus = (reversedBalance <= 0 && invoiceTotal > 0) ? 'paid' : (reversedPaid > 0 ? 'partial' : 'sent');

              const invCols = await getTableColumns(invoicesTableId);
              const invoiceUpdateData = { status: reversedStatus };
              if (invCols) {
                if (invCols.has('amount_paid')) invoiceUpdateData.amount_paid = reversedPaid;
                if (invCols.has('paid_amount')) invoiceUpdateData.paid_amount = reversedPaid;
                if (invCols.has('balance')) invoiceUpdateData.balance = reversedBalance;
                if (!invCols.has('amount_paid') && !invCols.has('paid_amount') && !invCols.has('balance')) {
                  invoiceUpdateData.amount_paid = reversedPaid;
                  invoiceUpdateData.paid_amount = reversedPaid;
                  invoiceUpdateData.balance = reversedBalance;
                }
              } else {
                invoiceUpdateData.amount_paid = reversedPaid;
                invoiceUpdateData.paid_amount = reversedPaid;
                invoiceUpdateData.balance = reversedBalance;
              }

              await safeUpdateRow(invoicesTableId, invoice.$id, invoiceUpdateData);
            }
          } catch (err) {
            // If invoice was deleted, proceed with payment deletion
          }
        }

        await tablesDB.deleteRow({
          databaseId,
          tableId: paymentsTableId,
          rowId: paymentId,
        });

        return res.json({ success: true, message: 'Payment voided successfully' });
      }

      // -------------------------------------------------------------
      // LEAD CONVERSION OPERATION
      // -------------------------------------------------------------
      case 'convertLeadToCustomer': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { leadId } = payload;

        if (!leadId) {
          return res.json({ success: false, error: 'Lead ID is required for conversion' }, 400);
        }

        let lead = null;
        try {
          lead = await tablesDB.getRow({
            databaseId,
            tableId: leadsTableId,
            rowId: leadId,
          });
        } catch (err) {
          return res.json({ success: false, error: 'Lead not found' }, 404);
        }

        if (!lead || lead.workspace_id !== verifiedWorkspaceId) {
          return res.json(
            { success: false, error: 'Forbidden: Cannot convert lead outside your workspace' },
            403
          );
        }

        const customerData = {
          name: (lead.customer_name || lead.title || 'Converted Client').trim(),
          phone: lead.phone ? lead.phone.trim() : '',
          email: lead.email ? lead.email.trim() : '',
          address: lead.address ? lead.address.trim() : '',
          notes: `Converted from lead "${lead.title}". ${lead.notes || ''}`.trim(),
          workspace_id: verifiedWorkspaceId,
          created_at: new Date().toISOString(),
        };

        const newCustomer = await tablesDB.createRow({
          databaseId,
          tableId: customersTableId,
          rowId: ID.unique(),
          data: customerData,
        });

        const updatedLead = await tablesDB.updateRow({
          databaseId,
          tableId: leadsTableId,
          rowId: leadId,
          data: { status: 'won' },
        });

        return res.json({
          success: true,
          data: {
            customer: newCustomer,
            lead: updatedLead,
          },
        });
      }

      // -------------------------------------------------------------
      // CUSTOMER ACTIVITY / LINKED RECORDS OPERATION
      // -------------------------------------------------------------
      case 'getCustomerActivity': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { customerId } = payload;

        if (!customerId) {
          return res.json({ success: false, error: 'Customer ID is required' }, 400);
        }

        const [jRes, qRes, iRes, allPayments] = await Promise.all([
          tablesDB.listRows({
            databaseId,
            tableId: jobsTableId,
            queries: [Query.equal('workspace_id', verifiedWorkspaceId), Query.equal('customer_id', customerId)],
          }),
          tablesDB.listRows({
            databaseId,
            tableId: quotesTableId,
            queries: [Query.equal('workspace_id', verifiedWorkspaceId), Query.equal('customer_id', customerId)],
          }),
          tablesDB.listRows({
            databaseId,
            tableId: invoicesTableId,
            queries: [Query.equal('workspace_id', verifiedWorkspaceId), Query.equal('customer_id', customerId)],
          }),
          getAllWorkspacePayments(verifiedWorkspaceId),
        ]);

        const paidByInvoice = {};
        for (const p of allPayments) {
          const invId = p.invoice_id || p.invoiceId;
          if (invId) {
            paidByInvoice[invId] = Math.round(((paidByInvoice[invId] || 0) + (Number(p.amount) || 0)) * 100) / 100;
          }
        }

        return res.json({
          success: true,
          data: {
            jobs: jRes.rows || [],
            quotes: qRes.rows || [],
            invoices: (iRes.rows || []).map((inv) =>
              normalizeInvoice(inv, paidByInvoice[inv.$id] !== undefined ? paidByInvoice[inv.$id] : null)
            ),
          },
        });
      }

      // -------------------------------------------------------------
      // GLOBAL SEARCH OPERATION
      // -------------------------------------------------------------
      case 'globalSearch': {
        const workspace = await getVerifiedWorkspace();
        if (!workspace) {
          return res.json(
            { success: false, error: 'Forbidden: No authorized workspace found for user' },
            403
          );
        }

        const verifiedWorkspaceId = workspace.$id;
        const { query = '' } = payload;
        const term = query.toLowerCase().trim();

        if (!term) {
          return res.json({
            success: true,
            data: { customers: [], leads: [], jobs: [], quotes: [], invoices: [] },
          });
        }

        const [cRes, lRes, jRes, qRes, iRes] = await Promise.all([
          tablesDB.listRows({ databaseId, tableId: customersTableId, queries: [Query.equal('workspace_id', verifiedWorkspaceId), Query.limit(30)] }),
          tablesDB.listRows({ databaseId, tableId: leadsTableId, queries: [Query.equal('workspace_id', verifiedWorkspaceId), Query.limit(30)] }),
          tablesDB.listRows({ databaseId, tableId: jobsTableId, queries: [Query.equal('workspace_id', verifiedWorkspaceId), Query.limit(30)] }),
          tablesDB.listRows({ databaseId, tableId: quotesTableId, queries: [Query.equal('workspace_id', verifiedWorkspaceId), Query.limit(30)] }),
          tablesDB.listRows({ databaseId, tableId: invoicesTableId, queries: [Query.equal('workspace_id', verifiedWorkspaceId), Query.limit(30)] }),
        ]);

        const customers = (cRes.rows || []).filter((c) =>
          (c.name && c.name.toLowerCase().includes(term)) ||
          (c.email && c.email.toLowerCase().includes(term)) ||
          (c.phone && c.phone.toLowerCase().includes(term))
        ).slice(0, 5);

        const leads = (lRes.rows || []).filter((l) =>
          (l.title && l.title.toLowerCase().includes(term)) ||
          (l.customer_name && l.customer_name.toLowerCase().includes(term)) ||
          (l.email && l.email.toLowerCase().includes(term))
        ).slice(0, 5);

        const jobs = (jRes.rows || []).filter((j) =>
          (j.title && j.title.toLowerCase().includes(term)) ||
          (j.customer_name && j.customer_name.toLowerCase().includes(term)) ||
          (j.address && j.address.toLowerCase().includes(term))
        ).slice(0, 5);

        const quotes = (qRes.rows || []).filter((q) =>
          (q.quote_number && q.quote_number.toLowerCase().includes(term)) ||
          (q.customer_name && q.customer_name.toLowerCase().includes(term))
        ).slice(0, 5);

        const invoices = (iRes.rows || []).filter((i) =>
          (i.invoice_number && i.invoice_number.toLowerCase().includes(term)) ||
          (i.customer_name && i.customer_name.toLowerCase().includes(term))
        ).map(normalizeInvoice).slice(0, 5);

        return res.json({
          success: true,
          data: { customers, leads, jobs, quotes, invoices },
        });
      }

      default:
        return res.json({ success: false, error: `Unknown action '${action}'` }, 400);
    }
  } catch (err) {
    error(`Execution error [${action}]: ` + (err.message || err));
    return res.json(
      { success: false, error: err.message || 'Internal Function Execution Error' },
      500
    );
  }
};
